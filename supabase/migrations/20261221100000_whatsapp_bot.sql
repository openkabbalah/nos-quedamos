alter table public.properties drop constraint properties_status_check,
 add constraint properties_status_check check(status in ('active','demo','draft'));
alter table public.leads add column bot_estado jsonb not null default '{}',
 add column bot_pausa timestamptz, add column bot_baja timestamptz;
alter table public.lead_mensajes add column bot_pendiente timestamptz,
 add column bot_media text, add column bot_intentos int not null default 0;
create index bot_cola on public.lead_mensajes(bot_pendiente) where bot_pendiente is not null;

create function private.bot_proteger() returns trigger language plpgsql set search_path='' as $$
begin
 if old.bot_baja is not null then new.bot_baja:=old.bot_baja; end if;
 if new.bot_baja is not null then
   new.bot_activo:=false; new.etapa:='perdido'; new.motivo_perdida:='opt-out';
 end if;
 if new.bot_activo or new.bot_baja is not null then new.bot_pausa:=null; end if;
 return new;
end $$;
create trigger bot_proteger before update on public.leads for each row execute function private.bot_proteger();

-- El alta es atómica y sólo se ejecuta para la respuesta de confirmación.
create function private.bot_alta(l public.leads,d jsonb) returns uuid language plpgsql set search_path='' as $$
declare p uuid:=gen_random_uuid(); org uuid; t uuid; u jsonb; n int:=0;
begin
 if l.property_id is not null or l.etapa<>'calificado' or l.bot_estado->>'paso' is distinct from 'confirmar'
    or not l.bot_activo or l.bot_baja is not null or l.email is null or
    not exists(select from public.lead_eventos where lead_id=l.id and tipo='consentimiento')
 then raise insufficient_privilege; end if;
 insert into public.organizations(property_id,name) values(p,d->>'nombre') returning id into org;
 insert into public.properties(id,organization_id,status,name,slug,location,description,policies,check_in,check_out,whatsapp,gallery)
 values(p,org,'draft',d->>'nombre','alojamiento-'||replace(p::text,'-',''),d->>'localidad',d->>'servicios',
 d->>'cancelacion',(d->>'ingreso')::time,(d->>'salida')::time,substr(l.whatsapp,2),
 array(select jsonb_array_elements_text(d->'galeria')));
 for u in select jsonb_array_elements(d->'tipos') loop
   insert into public.unit_types(property_id,name,capacity,base_price)
   values(p,u->>'nombre',(u->>'capacidad')::int,(u->>'precio')::bigint*100) returning id into t;
   for i in 1..(u->>'cantidad')::int loop
     n:=n+1;
     insert into public.units(property_id,unit_type_id,name) values(p,t,'U'||n);
   end loop;
 end loop;
 if n not between 1 and 100 or n is distinct from l.cantidad_unidades then raise invalid_parameter_value; end if;
 insert into public.team_invites(property_id,email,role) values(p,l.email,'owner');
 perform private.start_trial(p,l.email,false);
 update public.leads set property_id=p,etapa='prueba_activa',trial_inicio=(now() at time zone 'America/Argentina/Cordoba')::date,
 trial_fin=(now() at time zone 'America/Argentina/Cordoba')::date+15,bot_estado='{"paso":"listo"}' where id=l.id;
 insert into public.lead_eventos(lead_id,tipo) values(l.id,'alta_confirmada');
 return p;
end $$;
revoke all on function private.bot_alta(public.leads,jsonb) from public,anon,authenticated;
create function public.publicar_borrador(p uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 update public.properties set status='active' where id=p and status='draft';
 if not found then raise no_data_found; end if;
 insert into public.lead_eventos(lead_id,tipo) select id,'publicado' from public.leads where property_id=p;
end $$;
revoke all on function public.publicar_borrador(uuid) from public,anon;
grant execute on function public.publicar_borrador(uuid) to authenticated;

-- Un solo ingreso por lote, sin URLs con números. Sólo los mensajes nuevos en vivo se encolan.
create function public.wa_ingreso(items jsonb) returns void language plpgsql security definer set search_path='' as $$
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
    case when vivo and autor_msg='lead' and l.bot_baja is null and (l.bot_activo or l.bot_pausa<=now()) then clock_timestamp() end)
    on conflict(wamid) do nothing returning id into m;
   if m is null then continue; end if;
   if autor_msg='lead' and (x->>'stop')::boolean then
     update public.leads set bot_baja=now(),bot_estado='{}' where id=l.id;
   elsif vivo and autor_msg='fer' and (l.bot_activo or l.bot_pausa is not null) then
     update public.leads set bot_activo=false,bot_pausa=greatest(bot_pausa,instante+interval '12 hours') where id=l.id;
   end if;
 end loop;
end $$;

-- El reloj compartido limita los envíos aun con varias instancias de la Edge Function.
create table private.wa_reloj(id boolean primary key default true, siguiente timestamptz not null);
insert into private.wa_reloj values(true,now());
create function public.wa_siguiente() returns jsonb language plpgsql security definer set search_path='' as $$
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
 'phone',l.whatsapp,'attempt',m.bot_intentos+1,'at',extract(epoch from m.created_at)*1000,
 'enabled',l.bot_activo and l.bot_baja is null and l.etapa not in ('cliente','perdido'),
 'limited',(select count(*)>12 from public.lead_mensajes where lead_id=l.id and direccion='in' and created_at>now()-interval '1 minute'));
end $$;

create function public.wa_accion(mid uuid, op text, data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.lead_mensajes; l public.leads; d jsonb:=data->'perfil'; hoy date:=(now() at time zone 'America/Argentina/Cordoba')::date;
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
   if l.email is distinct from (d->>'email') or lower(trim(m.texto))<>'confirmo crear mi cuenta' then raise insufficient_privilege; end if;
   return to_jsonb(private.bot_alta(l,d));
 elsif op='estado' then
   if data->>'paso'='email' and l.bot_estado->>'paso'='consentir' then
     if lower(trim(m.texto))<>'acepto la prueba y autorizo datos y fotos' then raise insufficient_privilege; end if;
     insert into public.lead_eventos(lead_id,tipo,detalle) values(l.id,'consentimiento',jsonb_build_object('mensaje',m.id,'version',1));
   end if;
   update public.leads set bot_estado=data,nombre_alojamiento=coalesce(d->>'nombre',nombre_alojamiento),
    localidad=coalesce(d->>'localidad',localidad),cantidad_unidades=coalesce((d->>'cantidad')::int,cantidad_unidades),
    usa_booking_airbnb=coalesce(d->>'canales',usa_booking_airbnb),email=coalesce(d->>'email',email),
    etapa=case when data->>'paso'='email' and etapa='nuevo' then 'calificado' else etapa end where id=l.id;
   return 'true';
 else raise invalid_parameter_value;
 end if;
 update public.lead_mensajes set bot_pendiente=null,bot_media=null where id=mid;
 return to_jsonb(l.id);
end $$;
revoke all on function public.wa_ingreso(jsonb),public.wa_siguiente(),public.wa_accion(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.wa_ingreso(jsonb),public.wa_siguiente(),public.wa_accion(uuid,text,jsonb) to service_role;

-- Recuperar trabajos interrumpidos. Un único ticket efímero, sin copiar secretos del entorno.
alter table private.wa_reloj add column ticket uuid, add column vence timestamptz;
create function public.wa_ticket(valor uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update private.wa_reloj set ticket=null where ticket=valor and vence>now();
 return found;
end $$;
revoke all on function public.wa_ticket(uuid) from public,anon,authenticated;
grant execute on function public.wa_ticket(uuid) to service_role;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('wa-reanudar','* * * * *',$job$
   update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
   with token as (update private.wa_reloj set ticket=gen_random_uuid(),vence=now()+interval '55 seconds'
    where exists(select from public.lead_mensajes where bot_pendiente<=now()) returning ticket)
   select net.http_post(url:=u.decrypted_secret,headers:=jsonb_build_object('x-ticket',token.ticket),body:='{}'::jsonb)
   from token,vault.decrypted_secrets u where u.name='whatsapp_bot_url';
 $job$);
 end if;
end $$;
