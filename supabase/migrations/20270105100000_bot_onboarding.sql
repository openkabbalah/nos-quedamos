-- Se conservan los permisos existentes de public.wa_ingreso.
create or replace function public.wa_ingreso(items jsonb) returns void language plpgsql security definer set search_path='' as $$
declare x jsonb; l public.leads; m uuid; autor_msg text; vivo boolean; instante timestamptz;
begin
 for x in select jsonb_array_elements(items) loop
   if exists(select from public.lead_mensajes where wamid=x->>'id') then continue; end if;
   autor_msg:=x->>'author'; vivo:=not (x->>'history')::boolean;
   instante:=least(now(),to_timestamp((x->>'at')::bigint));
   -- Un contacto nuevo que escribe en vivo arranca con el bot activo. El historial importado y los chats de Fer no.
   insert into public.leads(whatsapp,origen,bot_activo) values(x->>'phone',case when (x->>'ad')::boolean then 'anuncio' else 'bot' end,
     (autor_msg='lead' and vivo and not coalesce((x->>'stop')::boolean,false)))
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
   -- Un NO a la pregunta puntual por fotos permite revisar el resumen.
   if autor_msg='lead' and (x->>'stop')::boolean and not (
     vivo and l.bot_activo and l.bot_estado @> '{"paso":"fotos","avisoFotos":true}'
     and l.bot_estado->'fotos'='[]'::jsonb and lower(trim(x->>'text')) ~ '^no[.! ]*$') then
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
   if data->>'revisar'='true' then
     insert into public.lead_eventos(lead_id,tipo,detalle)
       values(l.id,'pregunta_sin_respuesta',jsonb_build_object('mensaje',mid));
   end if;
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
   -- La autorización nueva se da sobre el resumen, en otro turno y sin cambios.
   if l.bot_estado->>'resumen'='true' then
     insert into public.lead_eventos(lead_id,tipo,detalle)
       values(l.id,'consentimiento',jsonb_build_object('mensaje',m.id,'version',3,'resumen',l.bot_estado->'turno'));
     if l.etapa='nuevo' then
       update public.leads set etapa='calificado' where id=l.id returning * into l;
     end if;
   end if;
   alta_id:=private.bot_alta(l,d);
   update public.lead_eventos set detalle=jsonb_build_object('mensaje',m.id,'fotos',jsonb_array_length(d->'galeria'),'avisar',true,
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

-- No duplicar los textos del chat. El evento de revisión apunta al turno original.
-- Un único seguimiento de onboarding; al responder se mantiene el paso guardado.
alter function private.wa_plantillas(timestamptz) rename to wa_plantillas_prueba;
create function private.wa_plantillas(instante timestamptz)
returns table(lead uuid,nombre text,entrada timestamptz,cierre timestamptz)
language sql stable set search_path='' as $$
 select * from private.wa_plantillas_prueba(instante)
 union all
 select l.id,'seguimiento_prueba',i.entrada,(h.ar::date+time '21:00') at time zone 'America/Argentina/Cordoba'
 from public.leads l
 cross join lateral (select instante at time zone 'America/Argentina/Cordoba' ar) h
 join lateral (select max(created_at) entrada from public.lead_mensajes
   where lead_id=l.id and autor='lead') i on i.entrada<instante-interval '24 hours'
 join lateral (select autor,created_at from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot' and b.created_at<instante-interval '24 hours'
 where private.wa_habil(h.ar::date) and h.ar::time>=time '08:00' and h.ar::time<time '21:00'
   and l.etapa in ('nuevo','calificado') and l.property_id is null and l.trial_inicio is null
   and l.bot_estado->>'paso' in ('email','tipos','fotos','confirmar')
   and l.bot_activo and l.bot_baja is null and l.bot_pausa is null and not l.bot_estado ? 'derivacion'
   and not exists(select from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null)
   and not exists(select from public.lead_eventos where lead_id=l.id and
     (tipo in ('recordatorio_reservado','recordatorio_enviado','recordatorio_fallido') or
      (tipo in ('plantilla_reservada','plantilla_enviada','plantilla_fallida') and detalle->>'plantilla'='seguimiento_prueba')))
$$;

create or replace function public.wa_resultado_plantilla(intento uuid, externo text, codigo integer)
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
   where id=destino and bot_baja is null and etapa in ('nuevo','calificado','prueba_activa','por_vencer');
 end if;
end $$;

create function private.wa_avisos_fer(instante timestamptz)
returns table(lead uuid,origen uuid,motivo text,fotos int)
language sql stable set search_path='' as $$
 select e.lead_id,e.id,'alta',(e.detalle->>'fotos')::int from public.lead_eventos e
 where e.tipo='alta_confirmada' and e.detalle->>'avisar'='true'
 and not exists(select from public.lead_eventos a where a.lead_id=e.lead_id and a.tipo='aviso_fer' and a.detalle->>'origen'=e.id::text)
 union all
 select l.id,b.id,'espera',jsonb_array_length(coalesce(l.bot_estado->'fotos','[]'))
 from public.leads l
 cross join lateral (select instante at time zone 'America/Argentina/Cordoba' ar) h
 join lateral (select id,autor,created_at,texto from public.lead_mensajes where lead_id=l.id
   order by created_at desc,id desc limit 1) b on b.autor='bot' and b.created_at<instante-interval '1 hour'
 where private.wa_habil(h.ar::date) and h.ar::time>=time '08:00' and h.ar::time<time '21:00'
   and b.texto not like 'Plantilla:%'
   and l.bot_activo and l.bot_baja is null and l.bot_pausa is null and l.etapa in ('nuevo','calificado')
   and l.property_id is null and l.bot_estado ? 'paso' and not l.bot_estado ? 'derivacion'
   and not exists(select from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null)
   and not exists(select from public.lead_eventos a where a.lead_id=l.id and a.tipo='aviso_fer'
     and a.detalle->>'motivo'='espera' and not exists(select from public.lead_mensajes
       where lead_id=l.id and autor='lead' and created_at>a.created_at))
$$;

create unique index wa_aviso_unico on public.lead_eventos((detalle->>'origen')) where tipo='aviso_fer';
create function public.wa_aviso_fer() returns jsonb language plpgsql security definer set search_path='' as $$
declare c record; intento uuid;
begin
 select a.*,l.nombre_alojamiento,l.nombre_contacto,l.localidad,l.cantidad_unidades into c
 from private.wa_avisos_fer(clock_timestamp()) a join public.leads l on l.id=a.lead
 order by a.motivo,a.origen limit 1 for update of l skip locked;
 if not found then return null; end if;
 insert into public.lead_eventos(lead_id,tipo,detalle) values(c.lead,'aviso_fer',
   jsonb_build_object('motivo',c.motivo,'origen',c.origen)) on conflict do nothing returning id into intento;
 if not found then return null; end if;
 return jsonb_build_object('id',intento,'lead',c.lead,'motivo',c.motivo,'nombre',coalesce(c.nombre_alojamiento,c.nombre_contacto),
 'zona',c.localidad,'unidades',c.cantidad_unidades,'fotos',c.fotos);
end $$;
revoke all on function private.wa_plantillas(timestamptz),private.wa_avisos_fer(timestamptz),public.wa_aviso_fer() from public,anon,authenticated;
grant execute on function public.wa_aviso_fer() to service_role;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('wa-reanudar','* * * * *',$job$
   update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
   with token as (update private.wa_reloj set ticket=gen_random_uuid(),vence=now()+interval '55 seconds'
    where exists(select from public.lead_mensajes where bot_pendiente<=now()-interval '8 seconds') or exists(select from private.wa_candidatos(now()))
       or exists(select from private.wa_avisos_fer(now()))
       or (extract(minute from now())::int%5=0 and exists(select from private.wa_plantillas(now()))) returning ticket)
   select net.http_post(url:=u.decrypted_secret,headers:=jsonb_build_object('x-ticket',token.ticket),body:='{}'::jsonb)
   from token,vault.decrypted_secrets u where u.name='whatsapp_bot_url';
 $job$);
 end if;
end $$;
