-- Calendario nacional del bot, independiente de feriados editables por alojamiento.
-- Ley 27.399. Mismo cómputo gregoriano de private.calendar_ar.
create function private.wa_habil(d date) returns boolean language plpgsql immutable strict set search_path='' as $$
declare
 y int:=extract(year from d);
 a int:=y%19; b int:=y/100; c int:=y%100;
 h int:=(19*a+b-b/4-(b-(b+8)/25+1)/3+15)%30;
 l int:=(32+2*(b%4)+2*(c/4)-h-c%4)%7;
 pascua date:=make_date(y,3,22)+h+l-7*((a+11*h+22*l)/451);
 fecha date;
begin
 if extract(isodow from d)=7 or d in (
   make_date(y,1,1),pascua-48,pascua-47,make_date(y,3,24),make_date(y,4,2),
   pascua-2,make_date(y,5,1),make_date(y,5,25),make_date(y,6,20),make_date(y,7,9),
   make_date(y,12,8),make_date(y,12,25)
 ) then return false; end if;
 foreach fecha in array array[make_date(y,6,17),make_date(y,8,17),make_date(y,10,12),make_date(y,11,20)] loop
   if d=fecha+(case extract(isodow from fecha)
     when 2 then -1 when 3 then -2 when 4 then 4 when 5 then 3 else 0 end)
   then return false; end if;
 end loop;
 return true;
end $$;

-- Dentro de 24 h sólo hay que intersectar dos días locales con la ventana.
-- Preferir el ideal o la próxima apertura. Si no existe, usar el último minuto hábil.
create function private.wa_horario(entrada timestamptz, desde timestamptz default '-infinity') returns timestamptz
language plpgsql stable strict set search_path='' as $$
declare
 zona constant text:='America/Argentina/Cordoba';
 ideal timestamptz:=entrada+interval '150 minutes';
 dia date:=(entrada at time zone zona)::date;
 inicio timestamptz; fin timestamptz; anterior timestamptz;
begin
 for i in 0..1 loop
   if not private.wa_habil(dia+i) then continue; end if;
   inicio:=greatest(desde,entrada+interval '30 minutes',((dia+i)+time '08:00') at time zone zona);
   fin:=least(entrada+interval '24 hours',((dia+i)+time '21:00') at time zone zona);
   if inicio>=fin then continue; end if;
   if ideal<fin then return greatest(inicio,ideal); end if;
   anterior:=greatest(inicio,fin-interval '1 minute');
 end loop;
 return anterior;
end $$;

-- NULL en programado señala que Fer debe atenderlo manualmente.
create function private.wa_agenda(instante timestamptz)
returns table(lead uuid,entrada timestamptz,ultimo uuid,programado timestamptz)
language sql stable set search_path='' as $$
 select l.id,i.created_at,b.id,private.wa_horario(i.created_at,instante) from public.leads l
 join lateral (select id,autor,created_at from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot'
 join lateral (select created_at from public.lead_mensajes where lead_id=l.id and autor='lead'
   order by created_at desc limit 1) i on i.created_at<b.created_at
 where l.etapa='nuevo' and l.bot_activo and l.bot_baja is null and l.bot_pausa is null
   and l.property_id is null and l.trial_inicio is null
   and l.bot_estado->>'paso' in ('nombre','localidad','consentir')
   and not (l.bot_estado @> '{"consentimiento":true}')
   and b.created_at<=instante and i.created_at>instante-interval '24 hours'
   and not exists(select from public.lead_mensajes where lead_id=l.id and
     (bot_pendiente is not null or (autor='fer' and created_at>=i.created_at)))
   and not exists(select from public.lead_eventos where lead_id=l.id and tipo in
     ('recordatorio_reservado','recordatorio_enviado','recordatorio_fallido','sin recontacto posible'))
   and (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot' and created_at>instante-interval '24 hours')<30
$$;

create or replace function private.wa_candidatos(instante timestamptz)
returns table(lead uuid,entrada timestamptz,ultimo uuid) language sql stable set search_path='' as $$
 select lead,entrada,ultimo from private.wa_agenda(instante)
 where programado is null or programado<=instante
$$;

create or replace function private.wa_recordatorio(instante timestamptz) returns jsonb language plpgsql set search_path='' as $$
declare l public.leads; c record; intento uuid;
begin
 select a.* into l from private.wa_candidatos(instante) x join public.leads a on a.id=x.lead
 order by x.entrada limit 1 for update of a skip locked;
 if not found then return null; end if;
 select * into c from private.wa_candidatos(instante) where lead=l.id;
 if not found then return null; end if;
 if private.wa_horario(c.entrada,instante) is null then
   insert into public.lead_eventos(lead_id,tipo,detalle)
   values(l.id,'sin recontacto posible',jsonb_build_object('turno',c.ultimo));
   return '{"manual":true}'::jsonb;
 end if;
 update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds' where siguiente<=clock_timestamp();
 if not found then return null; end if;
 -- Antes de contactar a Meta: ante timeout ambiguo se prefiere omitir a duplicar.
 insert into public.lead_eventos(lead_id,tipo,detalle) values(l.id,'recordatorio_reservado',jsonb_build_object('turno',c.ultimo))
 returning id into intento;
 return jsonb_build_object('id',intento,'phone',l.whatsapp,'at',extract(epoch from c.entrada)*1000,
   'paso',l.bot_estado->>'paso',
   'hasta',extract(epoch from least(c.entrada+interval '24 hours',
     (((instante at time zone 'America/Argentina/Cordoba')::date+time '21:00') at time zone 'America/Argentina/Cordoba')))*1000);
end $$;

revoke all on function private.wa_habil(date),private.wa_horario(timestamptz,timestamptz),private.wa_agenda(timestamptz)
 from public,anon,authenticated;
