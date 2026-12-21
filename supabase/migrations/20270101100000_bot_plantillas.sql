-- La reserva persiste incluso ante una respuesta ambigua de Graph.
create unique index lead_plantilla_unica on public.lead_eventos(lead_id,(detalle->>'plantilla'))
 where tipo in ('plantilla_reservada','plantilla_enviada','plantilla_fallida');

create function private.wa_plantillas(instante timestamptz)
returns table(lead uuid, nombre text, entrada timestamptz, cierre timestamptz)
language sql stable set search_path='' as $$
 with hora as (select instante at time zone 'America/Argentina/Cordoba' as local_ar)
 select l.id,p.nombre,i.entrada,(local_ar::date+time '21:00') at time zone 'America/Argentina/Cordoba'
 from public.leads l cross join hora
 cross join lateral (select max(created_at) entrada from public.lead_mensajes
   where lead_id=l.id and autor='lead') i
 cross join lateral (select case
   when l.trial_fin=local_ar::date+3 then 'prueba_por_vencer'
   when l.etapa='prueba_activa' and l.trial_fin>local_ar::date+3
     and i.entrada<instante-interval '24 hours' then 'seguimiento_prueba'
 end as nombre) p
 where private.wa_habil(local_ar::date) and local_ar::time>=time '08:00' and local_ar::time<time '21:00'
   and l.etapa in ('prueba_activa','por_vencer') and l.trial_inicio<=local_ar::date
   and p.nombre is not null and i.entrada is not null
   and l.bot_activo and l.bot_baja is null and l.bot_pausa is null and not (l.bot_estado ? 'derivacion')
   and not exists(select from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null)
   and (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot'
     and created_at>instante-interval '24 hours')<30
   and not exists(select from public.lead_eventos where lead_id=l.id
     and tipo in ('plantilla_reservada','plantilla_enviada','plantilla_fallida')
     and detalle->>'plantilla'=p.nombre)
$$;

create function public.wa_reservar_plantilla() returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.leads; c record; intento uuid;
begin
 select a.* into l from private.wa_plantillas(clock_timestamp()) x join public.leads a on a.id=x.lead
 order by a.trial_fin,x.entrada limit 1 for update of a skip locked;
 if not found then return null; end if;
 select * into c from private.wa_plantillas(clock_timestamp()) where lead=l.id;
 if not found then return null; end if;
 update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds' where siguiente<=clock_timestamp();
 if not found then return null; end if;
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(l.id,'plantilla_reservada',jsonb_build_object('plantilla',c.nombre))
 on conflict do nothing returning id into intento;
 if not found then return null; end if;
 return jsonb_build_object('id',intento,'phone',l.whatsapp,'nombre',c.nombre,
   'at',extract(epoch from c.entrada)*1000,'hasta',extract(epoch from c.cierre)*1000);
end $$;

create function public.wa_resultado_plantilla(intento uuid, externo text, codigo integer)
returns void language plpgsql security definer set search_path='' as $$
declare destino uuid; nombre text;
begin
 update public.lead_eventos set tipo=case when externo is null then 'plantilla_fallida' else 'plantilla_enviada' end,
   detalle=detalle||jsonb_build_object('codigo',codigo,'manual',externo is null)
 where id=intento and tipo='plantilla_reservada' returning lead_id,detalle->>'plantilla' into destino,nombre;
 if destino is null then return; end if;
 if externo is not null then
   insert into public.lead_mensajes(lead_id,direccion,autor,texto,wamid)
   values(destino,'out','bot','Plantilla: '||nombre,externo) on conflict(wamid) do nothing;
 else
   update public.leads set bot_activo=false,bot_pausa=null,
     proximo_seguimiento=least(proximo_seguimiento,(now() at time zone 'America/Argentina/Cordoba')::date)
   where id=destino and bot_baja is null and etapa in ('prueba_activa','por_vencer');
 end if;
end $$;

revoke all on function private.wa_plantillas(timestamptz),public.wa_reservar_plantilla(),
 public.wa_resultado_plantilla(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.wa_reservar_plantilla(),public.wa_resultado_plantilla(uuid,text,integer) to service_role;

do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('wa-reanudar','* * * * *',$job$
   update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
   with token as (update private.wa_reloj set ticket=gen_random_uuid(),vence=now()+interval '55 seconds'
    where exists(select from public.lead_mensajes where bot_pendiente<=now()-interval '8 seconds') or exists(select from private.wa_candidatos(now()))
       or (extract(minute from now())::int%5=0 and exists(select from private.wa_plantillas(now()))) returning ticket)
   select net.http_post(url:=u.decrypted_secret,headers:=jsonb_build_object('x-ticket',token.ticket),body:='{}'::jsonb)
   from token,vault.decrypted_secrets u where u.name='whatsapp_bot_url';
 $job$);
 end if;
end $$;
