-- Se conservan permisos de las dos RPC exclusivas del servicio y las validaciones de private.bot_alta.
create or replace function public.wa_siguiente() returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.lead_mensajes; l public.leads;
begin
 update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
 select a.* into m from public.lead_mensajes a where a.bot_pendiente<=clock_timestamp()
 and not exists(select from public.lead_mensajes b where b.lead_id=a.lead_id and b.bot_pendiente is not null
 and (b.bot_pendiente>clock_timestamp() or (b.bot_pendiente,b.id)<(a.bot_pendiente,a.id)))
 order by a.bot_pendiente limit 1 for update skip locked;
 if not found then return null; end if;
 select * into strict l from public.leads where id=m.lead_id for update;
 update public.lead_mensajes set bot_pendiente=now()+interval '2 minutes',bot_intentos=bot_intentos+1 where id=m.id;
 return jsonb_build_object('id',m.id,'text',m.texto,'media',m.bot_media,'state',l.bot_estado,
 -- Sólo turnos ya procesados de este lead. No duplicar el mensaje actual.
 'history',coalesce((select jsonb_agg(jsonb_build_object('direccion',h.direccion,'texto',h.texto)
    order by h.created_at,h.id) from (
      select id,created_at,direccion,texto from public.lead_mensajes
      where lead_id=l.id and id<>m.id and bot_pendiente is null
      order by created_at desc,id desc limit 8
    ) h),'[]'::jsonb),
 'phone',l.whatsapp,'attempt',m.bot_intentos+1,'at',extract(epoch from m.created_at)*1000,
 'enabled',l.bot_activo and l.bot_baja is null and l.etapa not in ('cliente','perdido'),
 'limited',(select count(*)>12 from public.lead_mensajes where lead_id=l.id and direccion='in' and created_at>now()-interval '1 minute'));
end $$;

create or replace function public.wa_accion(mid uuid, op text, data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare alta_id uuid; m public.lead_mensajes; l public.leads; d jsonb:=data->'perfil'; hoy date:=(now() at time zone 'America/Argentina/Cordoba')::date;
begin
 select * into strict m from public.lead_mensajes where id=mid for update;
 if m.bot_pendiente is null then return null; end if;
 select * into strict l from public.leads where id=m.lead_id for update;
 if op='enviado' then
   insert into public.lead_mensajes(lead_id,direccion,autor,texto,wamid)
     values(l.id,'out','bot',data->>'texto',data->>'wamid') on conflict(wamid) do nothing;
 elsif op='baja' then
   update public.leads set bot_baja=now(),bot_estado='{}' where id=l.id;
 elsif op='fin' or not l.bot_activo or l.bot_baja is not null or l.etapa in ('cliente','perdido') then
   update public.lead_mensajes set bot_pendiente=null,bot_media=null where id=mid;
   return null;
 elsif op='escalar' then
   if data->>'wamid' is not null then
     insert into public.lead_mensajes(lead_id,direccion,autor,texto,wamid)
       values(l.id,'out','bot',data->>'texto',data->>'wamid') on conflict(wamid) do nothing;
   end if;
   update public.leads set bot_activo=false,bot_pausa=null where id=l.id;
   insert into public.lead_eventos(lead_id,tipo) values(l.id,'requiere_atencion');
 elsif op='permiso' then
   if exists(select from public.lead_mensajes where lead_id=l.id and autor='fer' and created_at>=m.created_at)
      or (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot'
        and created_at>=hoy::timestamp at time zone 'America/Argentina/Cordoba')>=30 then return null; end if;
   update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds'
      where siguiente<=clock_timestamp();
   if not found then return '"esperar"'::jsonb; end if;
   return 'true';
 elsif op='alta' then
   -- Sólo el servicio puede confirmar, sobre el resumen guardado en otro turno.
   if data->'acepta' is distinct from 'true'::jsonb or l.email is distinct from (d->>'email')
      or l.bot_estado->>'paso' is distinct from 'confirmar'
      or l.bot_estado->>'turno' = m.id::text
      or not (d @> (l.bot_estado->'perfil'))
   then raise insufficient_privilege; end if;
   alta_id:=private.bot_alta(l,d);
   update public.lead_eventos set detalle=jsonb_build_object('mensaje',m.id,
     'a_completar',array(select campo from unnest(array['ingreso','salida','servicios','cancelacion']) as campos(campo)
       where not ((l.bot_estado->'perfil') ? campo)))
     where lead_id=l.id and tipo='alta_confirmada' and created_at=now();
   return to_jsonb(alta_id);
 elsif op='estado' then
   if data->'consentimiento'='true'::jsonb and l.bot_estado->>'paso'='consentir'
      and l.bot_estado->>'turno' is distinct from m.id::text then
     insert into public.lead_eventos(lead_id,tipo,detalle)
       values(l.id,'consentimiento',jsonb_build_object('mensaje',m.id,'texto',m.texto,'version',2));
   end if;
   update public.leads set bot_estado=data||jsonb_build_object('turno',m.id),nombre_alojamiento=coalesce(d->>'nombre',nombre_alojamiento),
    localidad=coalesce(d->>'localidad',localidad),cantidad_unidades=coalesce((d->>'cantidad')::int,cantidad_unidades),
    usa_booking_airbnb=coalesce(d->>'canales',usa_booking_airbnb),email=coalesce(d->>'email',email),
    etapa=case when etapa='nuevo' and exists(
       select from public.lead_eventos where lead_id=l.id and tipo='consentimiento'
     ) then 'calificado' else etapa end where id=l.id;
   return 'true';
 else raise invalid_parameter_value;
 end if;
 update public.lead_mensajes set bot_pendiente=null,bot_media=null where id=mid;
 return to_jsonb(l.id);
end $$;
