-- Adenda 31b. El aviso de vencimiento sigue siendo independiente del recontacto inicial.
create or replace function private.wa_plantillas_prueba(instante timestamptz)
returns table(lead uuid, nombre text, entrada timestamptz, cierre timestamptz)
language sql stable set search_path='' as $$
 with hora as (select instante at time zone 'America/Argentina/Cordoba' as local_ar)
 select l.id,'prueba_por_vencer'::text,i.entrada,(local_ar::date+time '21:00') at time zone 'America/Argentina/Cordoba'
 from public.leads l cross join hora
 cross join lateral (select max(created_at) entrada from public.lead_mensajes
   where lead_id=l.id and autor='lead') i
 where private.wa_habil(local_ar::date) and local_ar::time>=time '08:00' and local_ar::time<time '21:00'
   and l.etapa in ('prueba_activa','por_vencer') and l.trial_inicio<=local_ar::date
   and l.trial_fin=local_ar::date+3 and i.entrada is not null
   and l.bot_activo and l.bot_baja is null and l.bot_pausa is null and not (l.bot_estado ? 'derivacion')
   and not exists(select from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null)
   and (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot'
     and created_at>instante-interval '24 hours')<30
   and not exists(select from public.lead_eventos where lead_id=l.id
     and tipo in ('plantilla_reservada','plantilla_enviada','plantilla_fallida')
     and detalle->>'plantilla'='prueba_por_vencer')
$$;

create or replace function private.wa_candidatas_plantilla(instante timestamptz)
returns table(lead uuid,nombre text,entrada timestamptz,cierre timestamptz)
language sql stable set search_path='' as $$
 select * from private.wa_plantillas_prueba(instante)
 union all
 select l.id,case when l.bot_estado->>'paso' is null then 'seguimiento_prueba'
                  else 'alta_incompleta' end,i.entrada,(h.ar::date+time '21:00') at time zone 'America/Argentina/Cordoba'
 from public.leads l
 cross join lateral (select instante at time zone 'America/Argentina/Cordoba' ar) h
 join lateral (select max(created_at) entrada from public.lead_mensajes
   where lead_id=l.id and autor='lead') i on i.entrada<instante-interval '24 hours'
 join lateral (select autor,created_at from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot' and b.created_at<instante-interval '24 hours'
 where private.wa_habil(h.ar::date) and h.ar::time>=time '08:00' and h.ar::time<time '21:00'
   and l.etapa in ('nuevo','calificado') and l.property_id is null and l.trial_inicio is null
   and (l.bot_estado->>'paso' in ('nombre','localidad','tipos','fotos','confirmar')
     or (l.bot_estado->>'paso' is null and exists(
       select from public.lead_eventos where lead_id=l.id and tipo='motor_visto')))
   and l.bot_activo and l.bot_baja is null and l.bot_pausa is null and not l.bot_estado ? 'derivacion'
   and not exists(select from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null)
   and not exists(select from public.lead_eventos where lead_id=l.id and
     (tipo in ('recordatorio_reservado','recordatorio_enviado','recordatorio_fallido') or
      (tipo in ('plantilla_reservada','plantilla_enviada','plantilla_fallida') and detalle->>'plantilla' in ('seguimiento_prueba','alta_incompleta'))))
$$;

create or replace function private.wa_datos_completos(nombre text, alojamiento text, fin date)
returns boolean language sql immutable set search_path='' as $$
 select case nombre
   when 'alta_incompleta' then true
   when 'seguimiento_prueba' then coalesce(alojamiento ~ U&'[^[:space:][:cntrl:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]',false)
   when 'prueba_por_vencer' then fin is not null and isfinite(fin)
   else false end
$$;

create or replace function private.wa_reservar_plantilla(instante timestamptz)
returns jsonb language plpgsql set search_path='' as $$
declare l public.leads; c record; intento uuid;
begin
 -- Procesar las omisiones en lote, sin ocupar el turno de otro alojamiento.
 insert into public.lead_eventos(lead_id,tipo,detalle)
 select x.lead,'plantilla_no_corresponde',jsonb_build_object('plantilla',x.nombre,'motivo','faltan datos')
 from private.wa_plantillas(instante) x join public.leads a on a.id=x.lead
 where not private.wa_datos_completos(x.nombre,a.nombre_alojamiento,a.trial_fin)
 on conflict do nothing;
 select a.* into l from private.wa_plantillas(instante) x join public.leads a on a.id=x.lead
 where private.wa_datos_completos(x.nombre,a.nombre_alojamiento,a.trial_fin)
 order by a.trial_fin,x.entrada limit 1 for update of a skip locked;
 if not found then return null; end if;
 select * into c from private.wa_plantillas(instante) where lead=l.id;
 if not found or not private.wa_datos_completos(c.nombre,l.nombre_alojamiento,l.trial_fin)
 then return null; end if;
 update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds' where siguiente<=clock_timestamp();
 if not found then return null; end if;
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(l.id,'plantilla_reservada',jsonb_build_object('plantilla',c.nombre))
 on conflict do nothing returning id into intento;
 if not found then return null; end if;
 return jsonb_build_object('id',intento,'phone',l.whatsapp,'nombre',c.nombre,
   'nombre_contacto',coalesce(substring(l.nombre_contacto from '[^[:space:][:cntrl:]]+'),'buenas'),
   'nombre_alojamiento',case when c.nombre='seguimiento_prueba' then l.nombre_alojamiento end,
   'trial_fin',case when c.nombre='prueba_por_vencer' then l.trial_fin end,
   'at',extract(epoch from c.entrada)*1000,'hasta',extract(epoch from c.cierre)*1000);
end $$;
