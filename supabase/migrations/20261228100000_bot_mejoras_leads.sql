-- Nuevo consumidor. El webhook ya confirmó la recepción antes de esperar los 8 segundos.
create function public.wa_lote() returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.leads; m public.lead_mensajes; ids uuid[]; lote_texto text; fotos text[];
begin
 update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
 -- Serializar con wa_ingreso y otros workers. Un turno en curso tiene alquiler de dos minutos.
 select a.* into l from public.leads a join lateral (
   select max(bot_pendiente) as ultimo from public.lead_mensajes
    where lead_id=a.id and bot_pendiente is not null
 ) cola on cola.ultimo<=clock_timestamp()-interval '8 seconds'
 order by cola.ultimo limit 1 for update of a skip locked;
 if not found then return null; end if;
 select array_agg(id order by bot_pendiente desc,id desc),
        string_agg(texto,E'\n' order by bot_pendiente,id),
        array_agg(bot_media order by bot_pendiente,id) filter(where bot_media is not null)
 into ids,lote_texto,fotos from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null
 having max(bot_pendiente)<=clock_timestamp()-interval '8 seconds';
 if ids is null then return null; end if;
 select * into strict m from public.lead_mensajes where id=ids[1];
 -- Conservar cada original en la conversación. Sólo el último queda como dueño del turno.
 update public.lead_mensajes set bot_intentos=bot_intentos+1,
   bot_pendiente=case when id=m.id then clock_timestamp()+interval '2 minutes' end,
   bot_media=null where id=any(ids);
 return jsonb_build_object('id',m.id,'text',lote_texto,'medias',coalesce(fotos,'{}'),'state',l.bot_estado,
 'history',coalesce((select jsonb_agg(jsonb_build_object('direccion',h.direccion,'texto',h.texto)
    order by h.created_at,h.id) from (
      select id,created_at,direccion,texto from public.lead_mensajes
      where lead_id=l.id and not (id=any(ids)) and bot_pendiente is null
      order by created_at desc,id desc limit 8
    ) h),'[]'::jsonb),
 'phone',l.whatsapp,'attempt',(select max(bot_intentos) from public.lead_mensajes where id=any(ids)),
 'at',extract(epoch from m.created_at)*1000,
 'enabled',l.bot_activo and l.bot_baja is null and l.etapa not in ('cliente','perdido'),
 'limited',(select count(*)>12 from public.lead_mensajes where lead_id=l.id and direccion='in' and created_at>now()-interval '1 minute'));
end $$;

-- Un único seguimiento por lead, sólo en la apertura de la conversación.
create function private.wa_candidatos(instante timestamptz)
returns table(lead uuid,entrada timestamptz,ultimo uuid) language sql stable set search_path='' as $$
 select l.id,i.created_at,b.id from public.leads l
 join lateral (select id,autor,created_at from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot'
 join lateral (select created_at from public.lead_mensajes where lead_id=l.id and autor='lead'
   order by created_at desc limit 1) i on i.created_at<b.created_at
 where (instante at time zone 'America/Argentina/Cordoba')::time >= time '09:00'
   and (instante at time zone 'America/Argentina/Cordoba')::time < time '21:00'
   and l.etapa='nuevo' and l.bot_activo and l.bot_baja is null and l.bot_pausa is null
   and l.property_id is null and l.trial_inicio is null
   and l.bot_estado->>'paso' in ('nombre','localidad','consentir')
   and not (l.bot_estado @> '{"consentimiento":true}')
   and b.created_at<=instante-interval '150 minutes' and i.created_at>instante-interval '20 hours'
   and not exists(select from public.lead_mensajes where lead_id=l.id and
     (bot_pendiente is not null or (autor='fer' and created_at>=i.created_at)))
   and not exists(select from public.lead_eventos where lead_id=l.id and tipo in ('recordatorio_reservado','recordatorio_enviado','recordatorio_fallido'))
   and (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot' and created_at>instante-interval '24 hours')<30
$$;

create function private.wa_recordatorio(instante timestamptz) returns jsonb language plpgsql set search_path='' as $$
declare l public.leads; c record; intento uuid;
begin
 select a.* into l from private.wa_candidatos(instante) x join public.leads a on a.id=x.lead
 order by x.entrada limit 1 for update of a skip locked;
 if not found then return null; end if;
 select * into c from private.wa_candidatos(instante) where lead=l.id;
 if not found then return null; end if;
 update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds' where siguiente<=clock_timestamp();
 if not found then return null; end if;
 -- Antes de contactar a Meta: ante timeout ambiguo se prefiere omitir a duplicar.
 insert into public.lead_eventos(lead_id,tipo,detalle) values(l.id,'recordatorio_reservado',jsonb_build_object('turno',c.ultimo))
 returning id into intento;
 return jsonb_build_object('id',intento,'phone',l.whatsapp,'at',extract(epoch from c.entrada)*1000,
   'paso',l.bot_estado->>'paso');
end $$;

create function public.wa_recordatorio() returns jsonb language sql security definer set search_path='' as $$
 select private.wa_recordatorio(clock_timestamp())
$$;
revoke all on function private.wa_recordatorio(timestamptz) from public,anon,authenticated;

create function public.wa_resultado_recordatorio(intento uuid, mensaje text, externo text)
returns void language plpgsql security definer set search_path='' as $$
declare destino uuid;
begin
 update public.lead_eventos set tipo=case when externo is null then 'recordatorio_fallido' else 'recordatorio_enviado' end,
   detalle=detalle||jsonb_build_object('fecha',clock_timestamp())
 where id=intento and tipo='recordatorio_reservado' returning lead_id into destino;
 if destino is not null and externo is not null then
   insert into public.lead_mensajes(lead_id,direccion,autor,texto,wamid)
   values(destino,'out','bot',mensaje,externo) on conflict(wamid) do nothing;
 end if;
end $$;
revoke all on function private.wa_candidatos(timestamptz),public.wa_lote(),public.wa_recordatorio(),public.wa_resultado_recordatorio(uuid,text,text) from public,anon,authenticated;
grant execute on function public.wa_lote(),public.wa_recordatorio(),public.wa_resultado_recordatorio(uuid,text,text) to service_role;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('wa-reanudar','* * * * *',$job$
   update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
   with token as (update private.wa_reloj set ticket=gen_random_uuid(),vence=now()+interval '55 seconds'
    where exists(select from public.lead_mensajes where bot_pendiente<=now()-interval '8 seconds') or exists(select from private.wa_candidatos(now())) returning ticket)
   select net.http_post(url:=u.decrypted_secret,headers:=jsonb_build_object('x-ticket',token.ticket),body:='{}'::jsonb)
   from token,vault.decrypted_secrets u where u.name='whatsapp_bot_url';
 $job$);
 end if;
end $$;
