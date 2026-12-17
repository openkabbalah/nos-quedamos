-- Importes en centavos. Los porcentajes se redondean al centavo más cercano,
-- con los medios centavos hacia arriba (round de numeric positivo).
create table private.referral_config (
 singleton boolean primary key default true check(singleton),
 commission_pct numeric(5,2) not null default 30 check(commission_pct between 0 and 100),
 property_credit_cap_pct numeric(5,2) not null default 100 check(property_credit_cap_pct between 0 and 100),
 standard_trial_days int not null default 15 check(standard_trial_days between 1 and 365)
);
insert into private.referral_config default values;
create type public.referrer_type as enum ('ambassador','property','institutional');
create table public.ambassadors (
 id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users,
 name text not null check(length(trim(name))>0), email text unique, phone text, cuit text,
 active boolean not null default true, created_at timestamptz not null default now()
);
create table public.referral_codes (
 id uuid primary key default gen_random_uuid(), code text not null unique check(code ~ '^[A-Z0-9_-]{3,40}$'),
 type public.referrer_type not null, ambassador_id uuid references public.ambassadors,
 property_id uuid references public.properties on delete cascade, label text not null,
 commission_pct numeric(5,2) not null default 30 check(commission_pct between 0 and 100),
 referred_discount_pct numeric(5,2) not null default 0 check(referred_discount_pct between 0 and 100),
 referred_trial_days int check(referred_trial_days between 1 and 365),
 active boolean not null default true, created_at timestamptz not null default now(),
 check((type='property' and property_id is not null and ambassador_id is null)
 or (type<>'property' and property_id is null and ambassador_id is not null))
);
create table public.referrals (
 id uuid primary key default gen_random_uuid(), code_id uuid not null references public.referral_codes,
 referred_property_id uuid not null unique references public.properties,
 attributed_at timestamptz not null default now(), source text not null check(source in ('link','manual')),
 discount_pct numeric(5,2) not null, trial_days int not null
);
create index referrals_codes on public.referrals(code_id);
create table public.referral_ledger (
 id uuid primary key default gen_random_uuid(), referral_id uuid not null references public.referrals,
 code_id uuid not null references public.referral_codes,
 period text not null check(period ~ '^[0-9]{4}-(0[1-9]|1[012])$'),
 fee_paid_cents bigint not null check(fee_paid_cents>=0),
 commission_cents bigint not null check(commission_cents>=0),
 kind text not null check(kind in ('cash','credit')),
 status text not null default 'pending' check(status in ('pending','paid','applied','void')),
 paid_at timestamptz, note text, unique(referral_id,period,kind)
);
create index referral_period on public.referral_ledger(period,code_id);
create table public.ambassador_leads (
 id uuid primary key default gen_random_uuid(), name text not null, email text not null,
 phone text not null, occupation text not null, created_at timestamptz not null default now(),
 reviewed boolean not null default false
);
create table private.referral_requests (
 id uuid primary key default gen_random_uuid(), email text not null, name text not null, phone text not null,
 code_id uuid references public.referral_codes, created_at timestamptz not null default now(),
 property_id uuid references public.properties
);
create table private.billing_identity(
 property_id uuid primary key references public.properties on delete cascade, holder text,cuit text
);
-- No se expone ninguna tabla directamente. Las RPC devuelven proyecciones según rol.
alter table private.referral_config enable row level security;
alter table private.billing_identity enable row level security;
alter table private.referral_requests enable row level security;
alter table public.ambassadors enable row level security;
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_ledger enable row level security;
alter table public.ambassador_leads enable row level security;
revoke all on public.ambassadors,public.referral_codes,public.referrals,public.referral_ledger,public.ambassador_leads from public,anon,authenticated;

with a as (insert into public.ambassadors(name) values ('Secretaría de Turismo de Los Reartes') returning id,name)
insert into public.referral_codes(code,type,ambassador_id,label,commission_pct,referred_discount_pct,referred_trial_days)
select 'LOSREARTES','institutional',id,name,0,20,30 from a;

create function private.ref_code(v text) returns text language sql immutable set search_path='' as $$
 select upper(trim(v))
$$;
create function private.issue_code() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='active' and not exists(select from public.referral_codes where property_id=new.id) then
   insert into public.referral_codes(code,type,property_id,label,commission_pct)
   select 'NQ-'||upper(left(replace(new.id::text,'-',''),8)||right(new.id::text,8)),'property',new.id,new.name,commission_pct from private.referral_config;
 end if;
 return new;
end $$;
create trigger property_ref_code after insert or update of status on public.properties for each row execute function private.issue_code();
insert into public.referral_codes(code,type,property_id,label)
select 'NQ-'||upper(left(replace(id::text,'-',''),8)||right(id::text,8)),'property',id,name from public.properties where status='active';

create function private.valid_code(c public.referral_codes) returns boolean language sql stable set search_path='' as $$
 select c.active and (c.type='property' or exists(select from public.ambassadors where id=c.ambassador_id and active))
$$;
create function private.attach_ref(p uuid,ref text,src text,reassign boolean) returns void
language plpgsql set search_path='' as $$
declare c public.referral_codes; org public.organizations; identity_row private.billing_identity; days int;
begin
 perform pg_advisory_xact_lock(871245);
 select * into strict c from public.referral_codes x where code=private.ref_code(ref) and private.valid_code(x) for share;
 select o.* into strict org from public.organizations o join public.properties a on a.organization_id=o.id where a.id=p and a.status='active';
 select * into identity_row from private.billing_identity where property_id=p;
 if reassign and not exists(select from public.referrals where referred_property_id=p) then raise invalid_parameter_value; end if;
 if exists(
  select from public.properties a join public.organizations o on o.id=a.organization_id
  left join private.billing_identity i on i.property_id=a.id
  where a.id=c.property_id and (o.id=org.id or lower(o.billing_email)=lower(org.billing_email)
   or i.cuit=identity_row.cuit or lower(i.holder)=lower(identity_row.holder)
   or exists(select from public.members m join auth.users u on u.id=m.user_id
     where m.property_id=p and m.role='owner' and lower(u.email)=lower(o.billing_email)))
 ) or exists(
  select from public.ambassadors a where a.id=c.ambassador_id and
  (lower(a.email)=lower(org.billing_email) or a.cuit=identity_row.cuit or lower(a.name)=lower(identity_row.holder)
   or exists(select from public.members m join auth.users u on u.id=m.user_id where m.property_id=p
    and m.role='owner' and (m.user_id=a.user_id or lower(u.email)=lower(a.email))))
 ) or exists(
  select from public.members m join auth.users u on u.id=m.user_id
  where m.role='owner' and (m.property_id=c.property_id or m.user_id=(select user_id from public.ambassadors where id=c.ambassador_id))
  and (lower(u.email)=lower(org.billing_email) or exists(select from public.members where property_id=p and user_id=m.user_id and role='owner'))
 ) or exists(
  select from public.referrals r join public.referral_codes x on x.id=r.code_id
  where r.referred_property_id=c.property_id and x.property_id=p
 ) then raise exception 'Autorreferido o referencia recíproca' using errcode='22023'; end if;
 select coalesce(c.referred_trial_days,standard_trial_days) into days from private.referral_config;
 if reassign then
   -- Los asientos anteriores conservan su beneficiario y los beneficios pactados no cambian.
   update public.referrals set code_id=c.id,source='manual',attributed_at=now() where referred_property_id=p;
 else
   insert into public.referrals(code_id,referred_property_id,source,discount_pct,trial_days)
    values(c.id,p,src,c.referred_discount_pct,days);
   update public.organizations set expires_at=now()+make_interval(days=>days),
     founder_until=case when founder_until is not null then now()+make_interval(days=>days)+interval '12 months' end where id=org.id;
 end if;
end $$;

alter function public.platform_admin(text,uuid,jsonb) rename to platform_without_ref;
revoke execute on function public.platform_without_ref(text,uuid,jsonb) from public,anon,authenticated;
create function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare res jsonb; req private.referral_requests; ref text:=nullif(trim(payload->>'ref'),''); days int;
begin
 res:=public.platform_without_ref(op,p,payload);
 if op in ('create','activate') then
   p:=(res#>>'{}')::uuid;
   insert into private.billing_identity values(p,nullif(lower(trim(payload->>'holder')),''),nullif(regexp_replace(payload->>'cuit','[^0-9]','','g'),''));
   if nullif(payload->>'request','') is not null then
     select * into strict req from private.referral_requests where id=(payload->>'request')::uuid and property_id is null
       and email=lower(trim(payload->>'email')) for update;
     select code into ref from public.referral_codes where id=req.code_id;
     update private.referral_requests set property_id=p where id=req.id;
   end if;
   if ref is not null then perform private.attach_ref(p,ref,case when req.id is null then 'manual' else 'link' end,false);
   else
     select standard_trial_days into days from private.referral_config;
     update public.organizations set expires_at=now()+make_interval(days=>days),
       founder_until=case when founder_until is not null then now()+make_interval(days=>days)+interval '12 months' end where property_id=p;
   end if;
 end if;
 return res;
end $$;
revoke execute on function public.platform_admin(text,uuid,jsonb) from public,anon;
grant execute on function public.platform_admin(text,uuid,jsonb) to authenticated;

-- Se amplía el recibo original de MP. No se suponen importes para recibos históricos.
alter table private.platform_receipts add column period text, add column gross_cents bigint,
 add column discount_cents bigint, add column credit_cents bigint, add column net_cents bigint,
 add column recorded_by uuid, add unique(property_id,period);
alter table public.organizations add column synced_fee bigint, add column credit_paused boolean not null default false;
create function private.month_key(d timestamptz) returns text language sql stable set search_path='' as $$
 select to_char(d at time zone 'America/Argentina/Cordoba','YYYY-MM')
$$;
create function private.previous_month(m text) returns text language sql immutable set search_path='' as $$
 select to_char((m||'-01')::date-1,'YYYY-MM')
$$;
create function private.fee(p uuid,m text)
returns table(gross bigint,discount bigint,cap bigint,credit bigint,net bigint)
language sql stable set search_path='' as $$
 with base as (
   select o.monthly amount,coalesce(r.discount_pct,0) pct,
    cfg.property_credit_cap_pct lim,o.id org
   from public.organizations o cross join private.referral_config cfg
   left join public.referrals r on r.referred_property_id=o.property_id
   where o.property_id=p
 ), amounts as (
   select *,round(amount*pct/100)::bigint reduction from base
 ), credits as (
   select *,round((amount-reduction)*lim/100)::bigint maximum,
    coalesce((select sum(l.commission_cents) from public.referral_ledger l
      join public.referral_codes c on c.id=l.code_id join public.properties a on a.id=c.property_id
      where a.organization_id=org and l.period=private.previous_month(m)
      and l.kind='credit' and l.status in ('pending','applied')),0)::bigint earned from amounts
 )
 select amount,reduction,maximum,least(maximum,earned),amount-reduction-least(maximum,earned) from credits
$$;

create function private.book_fee(p uuid,m text,token text,at_time timestamptz,amount bigint,actor uuid default null)
returns void language plpgsql set search_path='' as $$
declare o public.organizations; f record; r public.referrals; c public.referral_codes;
 beneficiary uuid; reward bigint; available bigint; line record; allocated bigint;
begin
 if m is null or m!~'^[0-9]{4}-(0[1-9]|1[012])$' or m>private.month_key(now()) then raise invalid_parameter_value; end if;
 perform pg_advisory_xact_lock(871245);
 select * into strict o from public.organizations where property_id=p for update;
 if exists(select from private.platform_receipts where receipt=token or (property_id=p and period=m)) then return; end if;
 if o.subscription_status not in ('active','trial') or not exists(select from public.properties where id=p and status='active')
 then raise invalid_parameter_value; end if;
 select * into strict f from private.fee(p,m);
 if f.net is null or amount is distinct from f.net then raise exception 'El importe no coincide con el abono neto'; end if;
 insert into private.platform_receipts(receipt,property_id,approved,period,gross_cents,discount_cents,credit_cents,net_cents,recorded_by)
 values(token,p,at_time,m,f.gross,f.discount,f.credit,f.net,actor);
 update public.organizations set subscription_status='active',expires_at=greatest(expires_at,at_time+interval '1 month') where id=o.id;
 -- Solo se aplica el mes inmediato anterior. Se descarta cualquier excedente.
 available:=f.credit;
 for line in select l.id,l.commission_cents,l.period from public.referral_ledger l
  join public.referral_codes k on k.id=l.code_id join public.properties a on a.id=k.property_id
  where a.organization_id=o.id and l.kind='credit' and l.status='pending' and l.period<m order by l.id loop
   allocated:=case when line.period=private.previous_month(m) then least(available,line.commission_cents) else 0 end;
   update public.referral_ledger set status=case when allocated>0 then 'applied' else 'void' end,
    paid_at=now(),commission_cents=allocated where id=line.id;
   available:=available-allocated;
 end loop;
 if f.net=0 then return; end if;
 select * into r from public.referrals where referred_property_id=p and private.month_key(attributed_at)<=m;
 if not found then return; end if;
 select * into c from public.referral_codes x where id=r.code_id and private.valid_code(x);
 if not found or c.commission_pct=0 then return; end if;
 reward:=round(f.net::numeric*c.commission_pct/100)::bigint;
 if c.type='property' then
   select b.property_id into beneficiary from public.properties a join public.organizations b on b.id=a.organization_id
    where a.id=c.property_id and a.status='active' and b.subscription_status in ('trial','active') and b.expires_at>now();
   if not found then return; end if;
   select cap into available from private.fee(beneficiary,m);
   if available is null then return; end if;
   reward:=least(reward,greatest(0,available-coalesce((select sum(l.commission_cents)
    from public.referral_ledger l join public.referral_codes k on k.id=l.code_id
    join public.properties a on a.id=k.property_id join public.organizations b on b.id=a.organization_id
    where b.property_id=beneficiary and l.period=m and l.status<>'void'),0)));
 end if;
 if reward>0 then
 insert into public.referral_ledger(referral_id,code_id,period,fee_paid_cents,commission_cents,kind)
 values(r.id,c.id,m,f.net,reward,case when c.type='property' then 'credit' else 'cash' end)
 on conflict do nothing;
 end if;
end $$;

create function public.subscription_fee(p uuid) returns bigint language sql stable security definer set search_path='' as $$
 select f.net from public.organizations o cross join lateral private.fee(p,private.month_key(greatest(now(),o.expires_at))) f where o.property_id=p
$$;
create function public.confirm_subscription(subscription text,receipt text,approved timestamptz,amount bigint)
returns void language plpgsql security definer set search_path='' as $$
declare p uuid;
begin
 select property_id into strict p from public.organizations where subscription_id=subscription;
 perform private.book_fee(p,private.month_key(approved),receipt,approved,amount);
end $$;
-- Compatibilidad con el webhook anterior hasta actualizar el Worker.
create or replace function public.platform_credit(subscription text,receipt text,approved timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare o public.organizations;
begin
 select * into strict o from public.organizations where subscription_id=subscription;
 perform public.confirm_subscription(subscription,receipt,approved,o.monthly);
end $$;

-- El mantenimiento existente revisa cada 15 minutos el próximo importe de MP.
create or replace function public.demo_jobs(done uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 delete from private.demo_cleanup where property_id=done;
 update public.organizations set monthly=private.plan_price(false,channel_addon),
   synced_fee=coalesce(synced_fee,monthly)
 where founder_until<=now() and monthly=private.plan_price(true,channel_addon);
 return jsonb_build_object('photos',coalesce((select jsonb_agg(property_id) from private.demo_cleanup),'[]'),
 'plans',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'subscription',o.subscription_id,
   'amount',f.net,'paused',o.credit_paused,'due',o.expires_at<=now()))
 from public.organizations o cross join lateral private.fee(o.property_id,private.month_key(greatest(now(),o.expires_at))) f
 where o.subscription_id is not null and o.subscription_status in ('active','trial') and f.net is not null
 and (not o.credit_paused or o.expires_at<=now())
 and (coalesce(o.synced_fee,o.monthly)<>f.net or (f.net=0 and o.expires_at<=now()))),'[]'));
end $$;
create function public.subscription_synced(org uuid,amount bigint) returns void
language plpgsql security definer set search_path='' as $$
declare o public.organizations;
begin
 perform pg_advisory_xact_lock(871245);
 select * into strict o from public.organizations where id=org for update;
 update public.organizations set synced_fee=amount,credit_paused=amount=0 where id=org;
 if amount=0 and o.expires_at<=now() then
  perform private.book_fee(o.property_id,private.month_key(now()),'covered-'||org||'-'||private.month_key(now()),now(),0);
 end if;
end $$;
revoke execute on function public.confirm_subscription(text,text,timestamptz,bigint),public.subscription_fee(uuid),
 public.subscription_synced(uuid,bigint) from public,anon,authenticated;
grant execute on function public.confirm_subscription(text,text,timestamptz,bigint),public.subscription_fee(uuid),
 public.subscription_synced(uuid,bigint) to service_role;

create function public.referral_public(op text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.referral_codes; email_addr text:=lower(trim(payload->>'email'));
begin
 if nullif(trim(payload->>'code'),'') is not null then
  select * into c from public.referral_codes x where code=private.ref_code(payload->>'code') and private.valid_code(x);
  if not found then raise invalid_parameter_value; end if;
 end if;
 if op='benefits' then
   return (select jsonb_build_object('days',coalesce(c.referred_trial_days,standard_trial_days),'discount',coalesce(c.referred_discount_pct,0)) from private.referral_config);
 end if;
 if email_addr is null or email_addr !~ '^[^ @]+@[^ @]+[.][^ @]+$' or length(payload::text)>1800
 or coalesce(trim(payload->>'name'),'')='' or coalesce(trim(payload->>'phone'),'')='' then raise invalid_parameter_value; end if;
 if op='lead' and coalesce(trim(payload->>'occupation'),'')<>'' then
   insert into public.ambassador_leads(name,email,phone,occupation)
    values(payload->>'name',email_addr,payload->>'phone',payload->>'occupation');
 elsif op='register' then
   insert into private.referral_requests(email,name,phone,code_id) values(email_addr,payload->>'name',payload->>'phone',c.id);
 else raise invalid_parameter_value; end if;
 return 'true';
end $$;
revoke execute on function public.referral_public(text,jsonb) from public,anon,authenticated;
grant execute on function public.referral_public(text,jsonb) to service_role;

create function public.referral_admin(op text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare obj uuid:=nullif(payload->>'id','')::uuid; email_addr text:=nullif(lower(trim(payload->>'email')),'');
 cfg private.referral_config; aid uuid; ref_kind public.referrer_type; m text:=private.month_key(now());
begin
 if not private.is_admin() or auth.uid() is null then raise insufficient_privilege; end if;
 select * into cfg from private.referral_config;
 if op='config' then
  update private.referral_config set commission_pct=(payload->>'commission')::numeric,property_credit_cap_pct=(payload->>'cap')::numeric,standard_trial_days=(payload->>'days')::int;
 elsif op='ambassador' then
  if email_addr is null then raise invalid_parameter_value; end if;
  if obj is null then
   insert into public.ambassadors(name,email,phone,cuit) values(trim(payload->>'name'),email_addr,payload->>'phone',nullif(regexp_replace(payload->>'cuit','[^0-9]','','g'),'')) returning id into aid;
  else
   update public.ambassadors set email=email_addr,phone=payload->>'phone',cuit=nullif(regexp_replace(payload->>'cuit','[^0-9]','','g'),'')
   where id=obj and user_id is null returning id into strict aid;
  end if;
  update public.ambassador_leads set reviewed=true where email=email_addr;
  return to_jsonb(aid);
 elsif op='ambassadorStatus' then
  update public.ambassadors set active=not active where id=obj;
 elsif op='codeStatus' then
  update public.referral_codes set active=not active where id=obj;
 elsif op='code' then
  ref_kind:=(payload->>'type')::public.referrer_type;
  if obj is null then
   insert into public.referral_codes(code,label,type,ambassador_id,property_id,commission_pct,referred_discount_pct,referred_trial_days)
   values(private.ref_code(payload->>'code'),payload->>'label',ref_kind,
    case when ref_kind<>'property' then (payload->>'beneficiary')::uuid end,
    case when ref_kind='property' then (payload->>'beneficiary')::uuid end,
    coalesce(nullif(payload->>'commission','')::numeric,case when ref_kind='institutional' then 0 else cfg.commission_pct end),
    coalesce(nullif(payload->>'discount','')::numeric,0),nullif(payload->>'days','')::int);
  else
    update public.referral_codes set commission_pct=(payload->>'commission')::numeric,
    referred_discount_pct=(payload->>'discount')::numeric,referred_trial_days=nullif(payload->>'days','')::int where id=obj;
  end if;
 elsif op='identity' then
  insert into private.billing_identity values(obj,nullif(lower(trim(payload->>'holder')),''),nullif(regexp_replace(payload->>'cuit','[^0-9]','','g'),''))
  on conflict(property_id) do update set holder=excluded.holder,cuit=excluded.cuit;
 elsif op='reassign' then
  perform private.attach_ref(obj,payload->>'code','manual',true);
  insert into public.audit_log(property_id,actor_id,action,entity,entity_id,after_data)
   values(obj,auth.uid(),'reassign','referral',obj,jsonb_build_object('code',payload->>'code'));
 elsif op='pay' then
  update public.referral_ledger set status='paid',paid_at=now(),note=left(payload->>'note',500)
   where id=obj and kind='cash' and status='pending';
  if not found then raise invalid_parameter_value; end if;
 elsif op='receipt' then
   if not exists(select from public.organizations where property_id=obj and subscription_id is null) then raise invalid_parameter_value; end if;
   perform private.book_fee(obj,m,'manual-'||obj||'-'||m,now(),(payload->>'net')::bigint,auth.uid());
 elsif op='inbox' then
  return to_jsonb((select count(*) from public.ambassador_leads where not reviewed)+(select count(*) from private.referral_requests where property_id is null));
 else raise invalid_parameter_value; end if;
 return 'true';
end $$;

create function public.referral_dashboard(scope text,p uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare aid uuid; admin_view boolean:=scope='admin'; prop boolean:=scope='owner'; org uuid; m text:=private.month_key(now()); data jsonb;
begin
 if auth.uid() is null or scope is null then raise insufficient_privilege; end if;
 if admin_view and private.is_admin() then null;
 elsif prop and private.staff(p)='owner' then
   select organization_id into org from public.properties where id=p;
 elsif scope='ambassador' then
   update public.ambassadors a set user_id=auth.uid() from auth.users u where u.id=auth.uid()
    and u.email_confirmed_at is not null and lower(u.email)=a.email and a.user_id is null and a.active;
   select id into aid from public.ambassadors where user_id=auth.uid() and active;
   if aid is null then raise insufficient_privilege; end if;
 else raise insufficient_privilege; end if;
 if not prop then p:=null; end if;
 with codes as (select * from public.referral_codes c where admin_view or c.ambassador_id=aid or c.property_id=p),
 list as (
 select r.referred_property_id id,a.name,c.code,
 case when o.expires_at<=now() or o.subscription_status not in ('active','trial') then 'Baja'
 when o.subscription_status='trial' then 'Prueba' else 'Activo' end status,
 case when prop or admin_view then f.net::text end fee,
 coalesce((select sum(l.commission_cents) from public.referral_ledger l where l.referral_id=r.id and l.code_id=c.id and l.period=m and l.status<>'void'),0)::text earned,
 r.source,r.attributed_at
 from public.referrals r join codes c on c.id=r.code_id join public.properties a on a.id=r.referred_property_id
 join public.organizations o on o.id=a.organization_id cross join lateral private.fee(o.property_id,m) f
 ), history as (
 select l.id,c.code,l.period,l.kind,l.status,l.commission_cents::text amount,l.paid_at,
 case when admin_view then l.note end note,
 case when admin_view then l.fee_paid_cents::text end fee,a.name
 from public.referral_ledger l join codes c on c.id=l.code_id join public.referrals r on r.id=l.referral_id
 join public.properties a on a.id=r.referred_property_id
 )
 select jsonb_build_object('month',m,
 'codes',coalesce((select jsonb_agg(to_jsonb(c) order by c.code) from codes c),'[]'),
 'referrals',coalesce((select jsonb_agg(to_jsonb(x) order by x.name) from list x),'[]'),
 'ledger',coalesce((select jsonb_agg(to_jsonb(h) order by h.period desc) from history h),'[]'),
 'receipts',coalesce((select jsonb_agg(jsonb_build_object('period',b.period,'name',a.name,'gross',b.gross_cents::text,
 'discount',b.discount_cents::text,'credit',b.credit_cents::text,'net',b.net_cents::text) order by b.period desc)
 from private.platform_receipts b join public.properties a on a.id=b.property_id
 where b.period is not null and (admin_view or b.property_id=p)),'[]')) into data;
 if prop then
  return data|| (select jsonb_build_object('own',(f.gross-f.discount)::text,'cap',cfg.property_credit_cap_pct,'name',a.name)
  from public.organizations o join public.properties a on a.id=p cross join private.referral_config cfg
  cross join lateral private.fee(o.property_id,m) f where o.id=org);
 elsif admin_view then
  return data||jsonb_build_object('config',(select to_jsonb(t) from private.referral_config t),
   'ambassadors',coalesce((select jsonb_agg(to_jsonb(t) order by name) from public.ambassadors t),'[]'),
   'leads',coalesce((select jsonb_agg(to_jsonb(t) order by created_at desc) from public.ambassador_leads t where not reviewed),'[]'),
   'requests',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('code',c.code) order by t.created_at desc)
      from private.referral_requests t left join public.referral_codes c on c.id=t.code_id where t.property_id is null),'[]'),
   'properties',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'net',f.net::text,
    'manual',o.subscription_id is null and o.monthly is not null and not exists(select from private.platform_receipts b where b.property_id=a.id and b.period=m)) order by a.name)
     from public.properties a join public.organizations o on o.property_id=a.id cross join lateral private.fee(a.id,m) f where a.status='active'),'[]'));
 end if;
 return data;
end $$;
revoke execute on function public.referral_admin(text,jsonb),public.referral_dashboard(text,uuid) from public,anon;
grant execute on function public.referral_admin(text,jsonb),public.referral_dashboard(text,uuid) to authenticated;
revoke execute on function private.ref_code(text),private.issue_code(),private.valid_code(public.referral_codes),
 private.attach_ref(uuid,text,text,boolean),private.month_key(timestamptz),private.previous_month(text),private.fee(uuid,text),
 private.book_fee(uuid,text,text,timestamptz,bigint,uuid) from public,anon,authenticated;
