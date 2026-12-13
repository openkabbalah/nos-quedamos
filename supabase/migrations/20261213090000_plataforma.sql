alter table public.properties add constraint platform_routes check(slug not in ('estado','privacidad','terminos'));
-- Los plazos existentes sin vencimiento se conservan hasta activar la facturación.
alter table public.organizations add column monthly bigint check(monthly>0),
 add column subscription_id text unique, add column checkout_url text, add column billing_email text;

create function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 org uuid; x jsonb; g uuid; b uuid; u uuid; d date; n int; amount bigint; paid bigint;
 owner_email text:=lower(trim(payload->>'email'));
 count_rows int:=0;
begin
 if not private.is_admin() or auth.uid() is null then raise insufficient_privilege; end if;
 if op='list' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'slug',a.slug,
    'plan',o.plan,'monthly',o.monthly::text,'email',o.billing_email,'until',o.expires_at,
    'status',case when o.expires_at<=now() then 'expired' else o.subscription_status end,
    'url',o.checkout_url,'subscription',o.subscription_id,
    'units',(select count(*) from public.units where property_id=a.id),
    'team',(select count(*) from public.members where property_id=a.id),
    'reservations',(select count(*) from public.bookings where property_id=a.id and created_at>=now()-interval '30 days' and status not in ('expired','in_payment'))
    ) order by a.created_at desc) from public.properties a join public.organizations o on o.id=a.organization_id),'[]');
 end if;
 if op='create' then
   p:=gen_random_uuid();
   insert into public.organizations(property_id,name,plan,monthly,expires_at,billing_email)
    values(p,payload->>'name',payload->>'plan',(payload->>'monthly')::bigint,now()+interval '30 days',owner_email) returning id into org;
   insert into public.properties(id,organization_id,name,slug,location,check_in,check_out)
    values(p,org,payload->>'name',payload->>'slug',payload->>'location','15:00','10:00');
   insert into public.team_invites(property_id,email,role) values(p,owner_email,'owner');
   for x in select value from jsonb_array_elements(payload->'units') loop
     insert into public.unit_types(property_id,name,capacity,base_price)
      values(p,x->>'type',(x->>'capacity')::int,(x->>'price')::bigint)
      on conflict(property_id,name) do update set name=excluded.name
      where unit_types.capacity=excluded.capacity and unit_types.base_price=excluded.base_price returning id into strict u;
     insert into public.units(property_id,unit_type_id,name) values(p,u,x->>'unit');
   end loop;
 elsif op='configure' then
   update public.organizations set monthly=(payload->>'monthly')::bigint,billing_email=owner_email,
    plan=payload->>'plan',expires_at=coalesce(expires_at,now()+interval '30 days')
    where property_id=p and subscription_id is null;
   if not found then raise invalid_parameter_value; end if;
 elsif op='view' then
   if nullif(trim(payload->>'reason'),'') is null then raise invalid_parameter_value; end if;
 elsif op='import' then
   perform from public.properties where id=p for update;
   for x in select value from jsonb_array_elements(payload->'rows') loop
    d:=(x->>'check_in')::date; n:=(x->>'check_out')::date-d;
    amount:=(x->>'total')::bigint; paid:=(x->>'paid')::bigint;
    if n not between 1 and 3650 or paid not between 0 and amount or nullif(x->>'code','') is null then raise invalid_parameter_value; end if;
    select id into strict u from public.units where property_id=p and name=x->>'unit';
    insert into public.guests(property_id,name,email,whatsapp) values(p,x->>'name',nullif(x->>'email',''),nullif(x->>'phone','')) returning id into g;
    insert into public.bookings(property_id,code,guest_id,check_in,check_out,adults,total,deposit,balance,status,origin,channel)
    values(p,x->>'code',g,d,d+n,(x->>'adults')::int,amount,paid,amount-paid,(x->>'status')::public.booking_status,'csv',x->>'channel') returning id into b;
    insert into public.booking_units(property_id,unit_id,booking_id,nightly_prices)
     values(p,u,b,array(select amount/n+case when i<=amount%n then 1 else 0 end from generate_series(1,n) i));
    if paid>0 then insert into public.payments(property_id,booking_id,method,status,amount) values(p,b,'csv','paid',paid); end if;
    delete from public.message_log where booking_id=b and status='queued';
    count_rows:=count_rows+1;
   end loop;
 else raise invalid_parameter_value;
 end if;
 insert into public.audit_log(property_id,actor_id,action,entity,entity_id,after_data)
 values(p,auth.uid(),op,'platform',p,jsonb_build_object('reason',payload->>'reason','rows',count_rows));
 if op='view' then
   return jsonb_build_object('calendar',public.panel_window(p,current_date-1,current_date+30),
    'name',(select name from public.properties where id=p));
 end if;
 return to_jsonb(p);
end $$;
revoke execute on function public.platform_admin(text,uuid,jsonb) from public,anon;
grant execute on function public.platform_admin(text,uuid,jsonb) to authenticated;

-- El selector operativo solo muestra membresías reales. Soporte entra por /admin.
create or replace function public.panel_properties() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name||case when o.expires_at<=now() then ' · Abono vencido · Solo lectura' else '' end,'slug',p.slug,'role',private.staff(p.id)) order by p.name,p.id),'[]')
 from public.properties p join public.organizations o on o.id=p.organization_id where private.staff(p.id) is not null
$$;

create function private.billing_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare deadline timestamptz;
begin
 select o.expires_at into deadline from public.properties a join public.organizations o on o.id=a.organization_id
 where a.id=coalesce(new.property_id,old.property_id);
 if deadline<=now() and (
   (auth.uid() is not null and not private.is_admin() and coalesce(auth.jwt()->>'role','authenticated')<>'service_role')
   or (tg_table_name='bookings' and tg_op='INSERT' and deadline+interval '7 days'<=now())
 ) then raise exception 'Abono vencido' using errcode='42501'; end if;
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['properties','units','unit_types','rates','seasons','bookings','booking_units','blocks','payments','guests','coupons','extras','extra_slots','promotions','message_templates','members','team_invites','holidays','checkins','booking_extras','rate_plans','waitlist','group_quotes','vouchers'] loop
 execute format('create trigger billing_guard after insert or update or delete on public.%I for each row execute function private.billing_guard()',t);
 end loop;
end $$;

alter function public.booking_page(text) rename to platform_page_data;
revoke execute on function public.platform_page_data(text) from service_role,authenticated,anon,public;
create function public.booking_page(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.platform_page_data(p_slug) from public.properties a join public.organizations o on o.id=a.organization_id
 where a.slug=p_slug and (o.expires_at is null or o.expires_at+interval '7 days'>now())
$$;
revoke execute on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

create table private.platform_receipts(
 receipt text primary key,property_id uuid not null references public.properties(id),approved timestamptz not null
);
alter table private.platform_receipts enable row level security;
create function public.platform_credit(subscription text,receipt text,approved timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare o public.organizations;
begin
 select * into strict o from public.organizations where subscription_id=subscription for update;
 insert into private.platform_receipts values(receipt,o.property_id,approved) on conflict do nothing;
 if found then
   update public.organizations set subscription_status='active',
    expires_at=greatest(expires_at,approved+interval '1 month') where id=o.id;
 end if;
end $$;
revoke execute on function public.platform_credit(text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.platform_credit(text,text,timestamptz) to service_role;
