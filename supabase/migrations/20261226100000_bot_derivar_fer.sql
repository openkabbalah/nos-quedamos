-- Se mantienen los permisos existentes. wa_siguiente ya devuelve bot_estado para leads pausados.
create or replace function private.bot_proteger() returns trigger language plpgsql set search_path='' as $$
begin
 if old.bot_baja is not null then new.bot_baja:=old.bot_baja; end if;
 if new.bot_baja is not null then
   new.bot_activo:=false; new.etapa:='perdido'; new.motivo_perdida:='opt-out';
 end if;
 if new.bot_activo or new.bot_baja is not null then
   new.bot_pausa:=null;
   new.bot_estado:=new.bot_estado-'derivacion'-'aviso';
 end if;
 return new;
end $$;
create or replace function public.wa_ingreso(items jsonb) returns void language plpgsql security definer set search_path='' as $$
declare x jsonb; l public.leads; m uuid; autor_msg text; vivo boolean; instante timestamptz;
begin
 for x in select jsonb_array_elements(items) loop
   if exists(select from public.lead_mensajes where wamid=x->>'id') then continue; end if;
   autor_msg:=x->>'author'; vivo:=not (x->>'history')::boolean;
   instante:=least(now(),to_timestamp((x->>'at')::bigint));
   insert into public.leads(whatsapp,origen) values(x->>'phone',case when (x->>'ad')::boolean then 'anuncio' else 'bot' end)
    on conflict(whatsapp) do nothing;
   select * into strict l from public.leads where whatsapp=x->>'phone' for update;
   insert into public.lead_mensajes(lead_id,created_at,direccion,autor,texto,wamid,bot_media,bot_pendiente)
    values(l.id,instante,case when autor_msg='lead' then 'in' else 'out' end,autor_msg,x->>'text',x->>'id',
    case when vivo and autor_msg='lead' then x->>'media' end,
    case when vivo and autor_msg='lead' and l.bot_baja is null and (
      l.bot_activo or l.bot_pausa<=now() or (
        l.bot_estado ? 'derivacion' and not (l.bot_estado ? 'aviso')
        and l.etapa not in ('cliente','perdido') and not coalesce((x->>'stop')::boolean,false)
        and (l.bot_estado->>'derivacion')::timestamptz > clock_timestamp()-interval '12 hours'
        and instante >= date_trunc('second',(l.bot_estado->>'derivacion')::timestamptz)
      )
    ) then clock_timestamp() end)
    on conflict(wamid) do nothing returning id into m;
   if m is null then continue; end if;
   if autor_msg='lead' and (x->>'stop')::boolean then
     update public.leads set bot_baja=now(),bot_estado='{}' where id=l.id;
   elsif vivo and autor_msg='fer' and l.bot_estado ? 'derivacion' then
     -- Fer ya se hizo cargo. Sigue pausado hasta la reactivación manual.
     update public.leads set bot_estado=bot_estado-'derivacion'-'aviso' where id=l.id;
   elsif vivo and autor_msg='fer' and (l.bot_activo or l.bot_pausa is not null) then
     update public.leads set bot_activo=false,bot_pausa=greatest(bot_pausa,instante+interval '12 hours') where id=l.id;
   end if;
 end loop;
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
 elsif op='fin' or (not l.bot_activo and op is distinct from 'permiso_aviso') or l.bot_baja is not null or l.etapa in ('cliente','perdido') then
   update public.lead_mensajes set bot_pendiente=null,bot_media=null where id=mid;
   return null;
 elsif op='escalar' then
   if data->>'wamid' is not null then
     insert into public.lead_mensajes(lead_id,direccion,autor,texto,wamid)
       values(l.id,'out','bot',data->>'texto',data->>'wamid') on conflict(wamid) do nothing;
   end if;
   update public.leads set bot_activo=false,bot_pausa=null,
     bot_estado=(bot_estado-'aviso')||jsonb_build_object('derivacion',clock_timestamp()) where id=l.id;
   insert into public.lead_eventos(lead_id,tipo) values(l.id,'requiere_atencion');
 elsif op in ('permiso','permiso_aviso') then
   if op='permiso_aviso' and (
     l.bot_activo or l.bot_pausa is not null or not (l.bot_estado ? 'derivacion')
     or m.direccion<>'in' or m.bot_intentos<>1
     or m.created_at < date_trunc('second',(l.bot_estado->>'derivacion')::timestamptz)
     or (l.bot_estado->>'derivacion')::timestamptz <= clock_timestamp()-interval '12 hours'
     or (l.bot_estado ? 'aviso' and l.bot_estado->>'aviso'<>mid::text)
   ) then return null; end if;
   if exists(select from public.lead_mensajes where lead_id=l.id and autor='fer' and created_at>=m.created_at)
      or (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot'
        and created_at>=hoy::timestamp at time zone 'America/Argentina/Cordoba')>=30 then return null; end if;
   update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds'
      where siguiente<=clock_timestamp();
   if not found then return '"esperar"'::jsonb; end if;
   if op='permiso_aviso' then
     -- Con el lead bloqueado, sólo este ingreso puede reintentar ante 429 o 5xx.
     update public.leads set bot_estado=bot_estado||jsonb_build_object('aviso',mid) where id=l.id;
   end if;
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
