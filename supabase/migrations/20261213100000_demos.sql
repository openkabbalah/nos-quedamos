alter table public.properties add column status text not null default 'active' check(status in ('demo','active')),
 add column demo_token uuid unique,
 add constraint demo_link check ((status='demo')=(demo_token is not null)),
 add constraint preview_route check(slug<>'vista');
alter table public.organizations add column founder_number int unique check(founder_number between 1 and 10),
 add column founder_until timestamptz, add column channel_addon boolean not null default false;
update public.organizations set expires_at=created_at+interval '15 days'
 where subscription_status='trial' and expires_at=created_at+interval '30 days' and subscription_id is null;

-- No se puede cambiar el estado desde los permisos de edición de Ajustes.
create function private.lock_demo() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user='authenticated' and (old.status,old.demo_token) is distinct from (new.status,new.demo_token)
 then raise insufficient_privilege; end if;
 return new;
end $$;
create trigger lock_demo before update on public.properties for each row execute function private.lock_demo();

-- Barrera común incluso para escrituras directas de la API y RPC con security definer.
create function private.active_only() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.properties where id=new.property_id and status='demo') then
   raise exception 'Vista previa sin operaciones' using errcode='42501';
 end if;
 return new;
end $$;
do $$ declare t text;
begin
 foreach t in array array['guests','bookings','booking_units','holds','payments','blocks','vouchers','waitlist','group_quotes',
 'experience_sales','checkins','booking_extras','mp_accounts','members','team_invites','message_log','extra_slots','extras',
 'rates','rate_plans','promotions','coupons','seasons'] loop
 execute format('create trigger active_only before insert or update on public.%I for each row execute function private.active_only()',t);
 end loop;
end $$;
create trigger active_only before insert or update on private.checkouts for each row execute function private.active_only();

create function private.create_demo(payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 p uuid:=coalesce((payload->>'storage_id')::uuid,gen_random_uuid()); token uuid:=gen_random_uuid(); org uuid; typ uuid; x jsonb;
begin
 if nullif(trim(payload->>'name'),'') is null or coalesce(jsonb_array_length(payload->'types'),0)=0 then raise invalid_parameter_value; end if;
 insert into public.organizations(property_id,name) values(p,payload->>'name') returning id into org;
 insert into public.properties(id,organization_id,status,demo_token,name,slug,location,description,check_in,check_out,
 policies,pets_policy,max_pets,pet_fee,whatsapp,brand_color,logo_url,gallery,video_url)
 values(p,org,'demo',token,payload->>'name',payload->>'slug',payload->>'location',payload->>'description',
 coalesce((payload->>'check_in')::time,'15:00'),coalesce((payload->>'check_out')::time,'10:00'),
 payload->>'policies',payload->>'pets_policy',coalesce((payload->>'max_pets')::int,0),coalesce((payload->>'pet_fee')::bigint,0),
 payload->>'whatsapp',payload->>'color',payload->>'logo_url',array(select jsonb_array_elements_text(payload->'gallery')),payload->>'video');
 for x in select value from jsonb_array_elements(payload->'types') loop
   if coalesce(jsonb_array_length(x->'units'),0)=0 or coalesce((x->>'base_price')::bigint,0)<=0 then raise invalid_parameter_value; end if;
   insert into public.unit_types(property_id,name,capacity,beds,description,amenities,base_price,photos)
   values(p,x->>'name',(x->>'capacity')::int,x->>'beds',x->>'description',array(select jsonb_array_elements_text(x->'amenities')),
     (x->>'base_price')::bigint,array(select jsonb_array_elements_text(x->'photos'))) returning id into typ;
   insert into public.units(property_id,unit_type_id,name,sort_order)
   select p,typ,value,n from jsonb_array_elements_text(x->'units') with ordinality u(value,n);
 end loop;
 return jsonb_build_object('id',p,'demo_token',token);
end $$;
grant usage on schema private to service_role;
create function public.import_demo(payload jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select private.create_demo(payload)
$$;
create function public.demo_page(token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.platform_page_data(p.slug)||jsonb_build_object('slug',p.slug,'whatsapp',null,'types',
 (select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'beds',t.beds,'photos',t.photos,'capacity',t.capacity,
 'description',t.description,'amenities',t.amenities,'price',t.base_price::text) order by t.name)
 from public.unit_types t where t.property_id=p.id))
 from public.properties p where p.status='demo' and p.demo_token=token
$$;
create or replace function public.booking_page(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.platform_page_data(p_slug) from public.properties a join public.organizations o on o.id=a.organization_id
 where a.status='active' and a.slug=p_slug and (o.expires_at is null or o.expires_at+interval '7 days'>now())
$$;

create function private.start_trial(p uuid,email text,addon boolean) returns void language plpgsql set search_path='' as $$
declare slot int;
begin
 perform pg_advisory_xact_lock(1291341);
 select coalesce(max(founder_number),0)+1 into slot from public.organizations where founder_number is not null;
 update public.organizations set billing_email=email,subscription_status='trial',expires_at=now()+interval '15 days',
 founder_number=case when slot<=10 then slot end,
 founder_until=case when slot<=10 then now()+interval '15 days'+interval '12 months' end,
 monthly=(case when slot<=10 then 3900000 else 4900000 end)+(case when addon then 2900000 else 0 end),channel_addon=addon
 where property_id=p;
end $$;

-- Cola durable para reintentar Storage si se interrumpe un borrado.
create table private.demo_cleanup(property_id uuid primary key);
alter table private.demo_cleanup enable row level security;
create or replace function private.signal_panel() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='properties' and tg_op='DELETE' then return null; end if;
 insert into public.panel_changes(property_id) values(coalesce(new.property_id,old.property_id))
 on conflict(property_id) do update set revision=excluded.revision;
 return null;
end $$;

create function public.remove_demo(p uuid) returns void language plpgsql security definer set search_path='' as $$
declare org uuid;
begin
 select organization_id into strict org from public.properties where id=p and status='demo' for update;
 insert into private.demo_cleanup values(p);
 delete from public.units where property_id=p;
 delete from public.unit_types where property_id=p;
 delete from public.holidays where property_id=p;
 delete from public.message_templates where property_id=p;
 delete from public.audit_log where property_id=p;
 delete from public.properties where id=p;
 delete from public.organizations where id=org;
end $$;
create function public.demo_jobs(done uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 delete from private.demo_cleanup where property_id=done;
 return jsonb_build_object('photos',coalesce((select jsonb_agg(property_id) from private.demo_cleanup),'[]'),
 'plans',coalesce((select jsonb_agg(jsonb_build_object('id',id,'subscription',subscription_id,'amount',case when channel_addon then 7800000 else 4900000 end))
 from public.organizations where founder_until<=now() and monthly in (3900000,6800000)),'[]'));
end $$;
create function private.expire_demos() returns void language plpgsql security definer set search_path='' as $$
declare p uuid;
begin
 for p in select id from public.properties where status='demo' and created_at<now()-interval '30 days' for update skip locked loop
   perform public.remove_demo(p);
 end loop;
end $$;

revoke execute on function private.lock_demo(),private.active_only(),private.create_demo(jsonb),private.start_trial(uuid,text,boolean),
 private.expire_demos(),public.demo_page(uuid),public.import_demo(jsonb),public.remove_demo(uuid),public.demo_jobs(uuid) from public,anon,authenticated;
grant execute on function private.create_demo(jsonb),public.demo_page(uuid),public.import_demo(jsonb),public.remove_demo(uuid),public.demo_jobs(uuid) to service_role;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('demo-expiration','0 6 * * *','select private.expire_demos()');
 perform cron.schedule('demo-maintenance','*/15 * * * *',$job$
  select net.http_post(url:=url.decrypted_secret,headers:=jsonb_build_object('content-type','application/json',
  'x-internal',secret.decrypted_secret),body:='{"action":"maintenance"}'::jsonb,timeout_milliseconds:=60000)
  from vault.decrypted_secrets url,vault.decrypted_secrets secret
  where url.name='payments_edge_url' and secret.name='payments_internal' and
  (exists(select from private.demo_cleanup) or exists(select from public.organizations where founder_until<=now() and monthly in (3900000,6800000)))
 $job$);
 end if;
end $$;

alter function public.platform_admin(text,uuid,jsonb) rename to platform_base;
revoke execute on function public.platform_base(text,uuid,jsonb) from authenticated,anon,public;
create function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
   return (select coalesce(jsonb_agg(item||jsonb_build_object('addon',o.channel_addon,'founder',o.founder_number,'founderUntil',o.founder_until)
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
 end if;
 if not exists(select from public.properties where id=p and status='active') then raise invalid_parameter_value; end if;
 if op='configure' then
   update public.organizations set channel_addon=addon,expires_at=coalesce(expires_at,now()+interval '15 days')
    where property_id=p and subscription_id is null returning
    (case when founder_until>now() then 3900000 else 4900000 end)+(case when addon then 2900000 else 0 end) into strict price;
   payload:=payload||jsonb_build_object('monthly',price);
 end if;
 return public.platform_base(op,p,payload);
end $$;
revoke execute on function public.platform_admin(text,uuid,jsonb) from public,anon;
grant execute on function public.platform_admin(text,uuid,jsonb) to authenticated;

create function public.demo_photos(p uuid,images jsonb) returns void language plpgsql security definer set search_path='' as $$
declare typ jsonb;
begin
 update public.properties set gallery=array(select jsonb_array_elements_text(images->'gallery')),logo_url=images->>'logo_url'
 where id=p and status='demo';
 if not found then raise invalid_parameter_value; end if;
 for typ in select value from jsonb_array_elements(images->'types') loop
   update public.unit_types set photos=array(select jsonb_array_elements_text(typ->'photos'))
    where property_id=p and id=(typ->>'id')::uuid;
   if not found then raise invalid_parameter_value; end if;
 end loop;
end $$;
revoke execute on function public.demo_photos(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.demo_photos(uuid,jsonb) to service_role;
