-- El único recordatorio alcanza también a quien dejó a medias las fotos o las Fechas Libres.
-- NULL en programado señala que Fer debe atenderlo manualmente.
create or replace function private.wa_agenda(instante timestamptz)
returns table(lead uuid,entrada timestamptz,ultimo uuid,programado timestamptz)
language sql stable set search_path='' as $$
 select l.id,i.created_at,b.id,private.wa_horario(i.created_at,instante) from public.leads l
 join lateral (select id,autor,created_at from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot'
 join lateral (select created_at from public.lead_mensajes where lead_id=l.id and autor='lead'
   order by created_at desc limit 1) i on i.created_at<b.created_at
 where l.etapa='nuevo' and l.bot_activo and l.bot_baja is null and l.bot_pausa is null
   and l.property_id is null and l.trial_inicio is null
   and (
     (l.bot_estado->>'paso' in ('nombre','localidad','consentir')
       and not (l.bot_estado @> '{"consentimiento":true}'))
     or l.bot_estado->>'paso'='fotos'
     -- Carga de Fechas Libres empezada y sin ninguna publicación desde ese número.
     or (l.bot_estado ? 'oferta' and not exists(select from public.offers o
       where o.active and o.created_at>=l.created_at
         and right(regexp_replace(o.whatsapp,'\D','','g'),8)=right(regexp_replace(l.whatsapp,'\D','','g'),8)))
   )
   and b.created_at<=instante and i.created_at>instante-interval '24 hours'
   and not exists(select from public.lead_mensajes where lead_id=l.id and
     (bot_pendiente is not null or (autor='fer' and created_at>=i.created_at)))
   and not exists(select from public.lead_eventos where lead_id=l.id and tipo in
     ('recordatorio_reservado','recordatorio_enviado','recordatorio_fallido','sin recontacto posible'))
   and (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot' and created_at>instante-interval '24 hours')<30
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
   'paso',case when l.bot_estado ? 'oferta' then 'oferta' else l.bot_estado->>'paso' end,
   'hasta',extract(epoch from least(c.entrada+interval '24 hours',
     (((instante at time zone 'America/Argentina/Cordoba')::date+time '21:00') at time zone 'America/Argentina/Cordoba')))*1000);
end $$;

