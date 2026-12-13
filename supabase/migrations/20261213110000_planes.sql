-- Planes Base y Pro. channel_addon pasa a significar "plan Pro" (incluye plantillas,
-- sincronización iCal y cobro con tarjeta por Mercado Pago).
comment on column public.organizations.channel_addon is 'Plan Pro';
alter table public.organizations add column upgrade_requested_at timestamptz;
alter table public.properties add column template text not null default 'clasica'
  check (template in ('clasica','galeria','explorar','compacta'));

-- Precio mensual en centavos según plan y cupo fundador.
create function private.plan_price(founder boolean,pro boolean) returns bigint
language sql immutable set search_path='' as $$
  select case when pro then case when founder then 5900000 else 7900000 end
              else case when founder then 3900000 else 4900000 end end
$$;

-- Pro efectivo: plan contratado, prueba vigente (se prueba todo) o vista previa.
create function private.is_pro(p uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce((select a.status='demo' or o.channel_addon
     or (o.subscription_status='trial' and o.expires_at>now())
   from public.properties a join public.organizations o on o.id=a.organization_id where a.id=p),false)
$$;

create or replace function private.start_trial(p uuid,email text,addon boolean) returns void language plpgsql set search_path='' as $$
declare slot int;
begin
 perform pg_advisory_xact_lock(1291341);
 select coalesce(max(founder_number),0)+1 into slot from public.organizations where founder_number is not null;
 update public.organizations set billing_email=email,subscription_status='trial',expires_at=now()+interval '15 days',
 founder_number=case when slot<=10 then slot end,
 founder_until=case when slot<=10 then now()+interval '15 days'+interval '12 months' end,
 monthly=private.plan_price(slot<=10,addon),channel_addon=addon
 where property_id=p;
end $$;

-- Datos públicos: se agregan plantilla, plan y la vidriera de tipos con precio desde.
alter function public.platform_page_data(text) rename to platform_page_core;
create function public.platform_page_data(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.platform_page_core(p_slug)||jsonb_build_object(
    'pro',private.is_pro(a.id),
    'template',case when private.is_pro(a.id) then a.template else 'clasica' end,
    'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'beds',t.beds,
      'photos',t.photos,'capacity',t.capacity,'description',t.description,'amenities',t.amenities,
      'price',t.base_price::text) order by t.base_price nulls last,t.name)
      from public.unit_types t where t.property_id=a.id),'[]'))
  from public.properties a where a.slug=p_slug
$$;
revoke execute on function public.platform_page_core(text),public.platform_page_data(text) from public,anon,authenticated,service_role;

-- La tarjeta por Mercado Pago es una función Pro.
alter function public.begin_checkout(jsonb,text,jsonb) rename to begin_checkout_core;
revoke execute on function public.begin_checkout_core(jsonb,text,jsonb) from public,anon,authenticated,service_role;
create function public.begin_checkout(p_request jsonb,p_ref text,p_contact jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r jsonb:=public.begin_checkout_core(p_request,p_ref,p_contact);
begin
  return r||jsonb_build_object('mercadoPago',coalesce((r->>'mercadoPago')::boolean,false)
    and private.is_pro((p_request->>'propertyId')::uuid));
end $$;
revoke execute on function public.begin_checkout(jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.begin_checkout(jsonb,text,jsonb) to service_role;

alter function public.mp_checkout(uuid) rename to mp_checkout_core;
revoke execute on function public.mp_checkout_core(uuid) from public,anon,authenticated,service_role;
create function public.mp_checkout(p_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_pro((select property_id from private.checkouts where token=p_token)) then
    raise exception 'Mercado Pago requiere el plan Pro' using errcode='42501';
  end if;
  return public.mp_checkout_core(p_token);
end $$;
revoke execute on function public.mp_checkout(uuid) from public,anon,authenticated;
grant execute on function public.mp_checkout(uuid) to service_role;

-- Precios nuevos en el alta, el cambio de plan y el vencimiento del cupo fundador.
create or replace function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 email text:=lower(trim(payload->>'email'));
 addon boolean:=coalesce((payload->>'addon')::boolean,false);
 price bigint;
begin
 if not private.is_admin() or auth.uid() is null then raise insufficient_privilege; end if;
 if op='demos' then
   return jsonb_build_object('founders',(select count(*) from public.organizations where founder_number is not null),
    'rows',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'token',demo_token,'phone',whatsapp,
     'days',greatest(0,ceil(extract(epoch from created_at+interval '30 days'-now())/86400))) order by created_at desc)
     from public.properties where status='demo'),'[]'));
 elsif op='list' then
   return (select coalesce(jsonb_agg(item||jsonb_build_object('addon',o.channel_addon,'founder',o.founder_number,
     'founderUntil',o.founder_until,'upgrade',o.upgrade_requested_at,'template',a.template)
     order by idx),'[]') from jsonb_array_elements(public.platform_base('list',null,'{}')) with ordinality f(item,idx)
     join public.properties a on a.id=(item->>'id')::uuid join public.organizations o on o.id=a.organization_id where a.status='active');
 elsif op='activate' then
   update public.properties set status='active',demo_token=null,whatsapp=coalesce(nullif(trim(payload->>'phone'),''),whatsapp)
    where id=p and status='demo' and coalesce(nullif(trim(payload->>'phone'),''),whatsapp) is not null;
   if not found then raise invalid_parameter_value; end if;
   perform private.start_trial(p,email,addon);
   insert into public.team_invites(property_id,email,role) values(p,email,'owner');
   insert into public.audit_log(property_id,actor_id,action,entity,entity_id) values(p,auth.uid(),'activate','platform',p);
   return to_jsonb(p);
 elsif op='create' then
   p:=(public.platform_base(op,null,payload||'{"monthly":4900000}')#>>'{}')::uuid;
   perform private.start_trial(p,email,addon);
   return to_jsonb(p);
 elsif op='template' then
   update public.properties set template=payload->>'template' where id=p;
   if not found then raise invalid_parameter_value; end if;
   return to_jsonb(p);
 end if;
 if not exists(select from public.properties where id=p and status='active') then raise invalid_parameter_value; end if;
 if op='configure' then
   update public.organizations set channel_addon=addon,upgrade_requested_at=null,expires_at=coalesce(expires_at,now()+interval '15 days')
    where property_id=p and subscription_id is null returning private.plan_price(founder_until>now(),addon) into strict price;
   payload:=payload||jsonb_build_object('monthly',price);
 end if;
 return public.platform_base(op,p,payload);
end $$;
revoke execute on function public.platform_admin(text,uuid,jsonb) from public,anon;
grant execute on function public.platform_admin(text,uuid,jsonb) to authenticated;

create or replace function public.demo_jobs(done uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 delete from private.demo_cleanup where property_id=done;
 return jsonb_build_object('photos',coalesce((select jsonb_agg(property_id) from private.demo_cleanup),'[]'),
 'plans',coalesce((select jsonb_agg(jsonb_build_object('id',id,'subscription',subscription_id,'amount',private.plan_price(false,channel_addon)))
 from public.organizations where founder_until<=now() and monthly=private.plan_price(true,channel_addon)),'[]'));
end $$;
revoke execute on function public.demo_jobs(uuid) from public,anon,authenticated;
grant execute on function public.demo_jobs(uuid) to service_role;

-- Sincronización de calendarios iCal (Airbnb, Booking y otros).
alter table public.units add column ical_token uuid not null default gen_random_uuid() unique;
create table public.ical_feeds (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id) on delete cascade,
  unit_id uuid not null,
  source text not null check (source in ('airbnb','booking','otro')),
  url text not null check (url ~ '^https://' and length(url)<=2000),
  synced_at timestamptz,
  requested_at timestamptz,
  request_id bigint,
  error text,
  events int not null default 0,
  conflicts jsonb not null default '[]',
  unique (unit_id,url),
  foreign key (property_id,unit_id) references public.units(property_id,id) on delete cascade
);
alter table public.ical_feeds enable row level security;
revoke all on public.ical_feeds from anon,authenticated;
grant select on public.ical_feeds to authenticated;
grant all on public.ical_feeds to service_role;
create policy owners_read on public.ical_feeds for select to authenticated
  using (private.staff(property_id)='owner' or (select private.is_admin()));
alter table public.blocks add column feed_id uuid references public.ical_feeds(id) on delete cascade,
  add column external_uid text;

-- Reemplaza los bloqueos del calendario externo. Las superposiciones con reservas
-- propias se registran como conflictos para que el dueño las resuelva.
create function private.ical_apply(f uuid,body text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  feed public.ical_feeds; ev text; d1 date; d2 date; uid text; n int:=0; clash jsonb:='[]';
  today date:=(now() at time zone 'America/Argentina/Cordoba')::date;
  label text;
begin
  select * into strict feed from public.ical_feeds where id=f for update;
  if body is null or body !~ 'BEGIN:VCALENDAR' then
    update public.ical_feeds set error='El enlace no devolvió un calendario válido',requested_at=null,request_id=null where id=f;
    return jsonb_build_object('error',true);
  end if;
  label:=case feed.source when 'airbnb' then 'Airbnb' when 'booking' then 'Booking' else 'Calendario externo' end;
  body:=regexp_replace(body,E'\\r?\\n[ \\t]','','g');
  delete from public.blocks where feed_id=f;
  for ev in select m[1] from regexp_matches(body,'BEGIN:VEVENT(.*?)END:VEVENT','g') m loop
    d1:=to_date(substring(ev from 'DTSTART[^:\r\n]*:(\d{8})'),'YYYYMMDD');
    d2:=coalesce(to_date(substring(ev from 'DTEND[^:\r\n]*:(\d{8})'),'YYYYMMDD'),d1+1);
    uid:=substring(ev from 'UID:([^\r\n]*)');
    continue when d1 is null or d2<=d1 or d2<=today or d1>today+730;
    d1:=greatest(d1,today);
    begin
      insert into public.blocks(property_id,unit_id,check_in,check_out,reason,origin,feed_id,external_uid)
        values(feed.property_id,feed.unit_id,d1,d2,label,'ical',f,uid);
      n:=n+1;
    exception when exclusion_violation then
      clash:=clash||jsonb_build_object('start',d1,'end',d2);
    end;
  end loop;
  update public.ical_feeds set synced_at=now(),error=null,events=n,conflicts=clash,requested_at=null,request_id=null where id=f;
  return jsonb_build_object('events',n,'conflicts',clash);
end $$;

-- Cada 15 minutos: procesa respuestas pendientes y pide de nuevo los calendarios con más
-- de 25 minutos. Solo para alojamientos Pro activos.
create function private.ical_tick() returns void
language plpgsql security definer set search_path='' as $$
declare f record;
begin
  for f in select i.id,r.status_code,r.content,r.timed_out,r.error_msg from public.ical_feeds i
    join net._http_response r on r.id=i.request_id loop
    if f.status_code=200 then perform private.ical_apply(f.id,f.content);
    else update public.ical_feeds set requested_at=null,request_id=null,
      error='No respondió (' || coalesce(f.status_code::text,f.error_msg,'sin respuesta') || ')' where id=f.id;
    end if;
  end loop;
  update public.ical_feeds set request_id=null,requested_at=null,error='Sin respuesta'
    where requested_at<now()-interval '10 minutes';
  for f in select i.id,i.url from public.ical_feeds i join public.properties a on a.id=i.property_id
    where a.status='active' and private.is_pro(a.id) and i.requested_at is null
      and (i.synced_at is null or i.synced_at<now()-interval '25 minutes') loop
    update public.ical_feeds set requested_at=now(),
      request_id=net.http_get(url:=f.url,timeout_milliseconds:=20000) where id=f.id;
  end loop;
end $$;

-- Ocupación exportada de una unidad (reservas, retenciones y bloqueos).
create function public.ical_export(token uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('name',a.name||' · '||u.name,'events',coalesce((select jsonb_agg(jsonb_build_object(
    'id',o.source||'-'||o.source_id,'start',o.check_in,'end',o.check_out) order by o.check_in)
    from private.occupancy o where o.unit_id=u.id and o.check_out>=current_date
      and (o.expires_at is null or o.expires_at>now())),'[]'))
  from public.units u join public.properties a on a.id=u.property_id
  where u.ical_token=token and a.status='active' and private.is_pro(a.id)
$$;

-- Plan, plantilla y calendarios para el panel del dueño.
create function public.panel_plan(p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if private.staff(p) is distinct from 'owner' and not private.is_admin() then raise insufficient_privilege; end if;
  return (select jsonb_build_object('pro',private.is_pro(a.id),'contracted',o.channel_addon,
    'trial',o.subscription_status='trial','until',o.expires_at,'founder',case when o.founder_until>now() then o.founder_number end,
    'founderUntil',o.founder_until,'monthly',o.monthly::text,'template',a.template,'slug',a.slug,
    'upgrade',o.upgrade_requested_at,'mercadoPago',exists(select from public.mp_accounts where property_id=a.id),
    'units',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,'token',u.ical_token) order by u.sort_order,u.name)
      from public.units u where u.property_id=a.id),'[]'),
    'feeds',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'unit',i.unit_id,'source',i.source,'url',i.url,
      'synced',i.synced_at,'error',i.error,'events',i.events,'conflicts',i.conflicts) order by i.created_at)
      from public.ical_feeds i where i.property_id=a.id),'[]'))
    from public.properties a join public.organizations o on o.id=a.organization_id where a.id=p);
end $$;

create function public.panel_plan_set(p uuid,op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
  if op='upgrade' then
    update public.organizations set upgrade_requested_at=now() where property_id=p;
  elsif not private.is_pro(p) then
    raise exception 'Función del plan Pro' using errcode='42501';
  elsif op='template' then
    update public.properties set template=payload->>'template' where id=p;
  elsif op='feed_add' then
    insert into public.ical_feeds(property_id,unit_id,source,url)
      values(p,(payload->>'unit')::uuid,payload->>'source',trim(payload->>'url'));
  elsif op='feed_remove' then
    delete from public.ical_feeds where property_id=p and id=(payload->>'id')::uuid;
  else raise invalid_parameter_value;
  end if;
  insert into public.audit_log(property_id,actor_id,action,entity,entity_id,after_data)
    values(p,auth.uid(),op,'plan',p,payload);
  return public.panel_plan(p);
end $$;

-- "Sincronizar ahora" desde el panel: el servidor descarga y aplica con service_role.
create function public.ical_feed_apply(f uuid,body text) returns jsonb
language sql security definer set search_path='' as $$ select private.ical_apply(f,body) $$;

revoke execute on function private.plan_price(boolean,boolean),private.is_pro(uuid),private.ical_apply(uuid,text),
  private.ical_tick(),public.ical_export(uuid),public.ical_feed_apply(uuid,text) from public,anon,authenticated;
revoke execute on function public.panel_plan(uuid),public.panel_plan_set(uuid,text,jsonb) from public,anon;
grant execute on function public.panel_plan(uuid),public.panel_plan_set(uuid,text,jsonb) to authenticated;
grant execute on function public.ical_export(uuid),public.ical_feed_apply(uuid,text),public.panel_plan(uuid) to service_role;

do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
  perform cron.schedule('ical-sync','*/15 * * * *','select private.ical_tick()');
  perform cron.schedule('demo-maintenance','*/15 * * * *',$job$
  select net.http_post(url:=url.decrypted_secret,headers:=jsonb_build_object('content-type','application/json',
  'x-internal',secret.decrypted_secret),body:='{"action":"maintenance"}'::jsonb,timeout_milliseconds:=60000)
  from vault.decrypted_secrets url,vault.decrypted_secrets secret
  where url.name='payments_edge_url' and secret.name='payments_internal' and
  (exists(select from private.demo_cleanup) or exists(select from public.organizations
    where founder_until<=now() and monthly=private.plan_price(true,channel_addon)))
 $job$);
 end if;
end $$;
