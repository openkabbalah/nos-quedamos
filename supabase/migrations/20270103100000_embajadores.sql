-- Reutilizar códigos, atribuciones y asientos existentes. Historial restringido:
-- la administración del programa no pertenece a una sede en particular.
create table private.referral_audit (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default clock_timestamp(), actor uuid,
 entidad text not null, operacion text not null, antes jsonb, despues jsonb
);
alter table private.referral_audit enable row level security;
revoke all on private.referral_audit from public,anon,authenticated;
create function private.audit_partner() returns trigger language plpgsql security definer set search_path='' as $$
declare omit text[]:=array['name','nombre_contacto','email','phone','cuit','occupation','note','holder'];
begin
 insert into private.referral_audit(actor,entidad,operacion,antes,despues)
 values(auth.uid(),tg_table_name,tg_op,to_jsonb(old)-omit,to_jsonb(new)-omit);
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['private.referral_config','public.ambassadors','public.referral_codes',
 'public.referrals','public.referral_ledger','private.referral_requests','public.ambassador_leads','private.billing_identity']
 loop
 execute format('create trigger referral_audit after insert or update or delete on %s for each row execute function private.audit_partner()',t);
 end loop;
end $$;

-- Un convenio no liquida efectivo. El beneficio se congela en referrals al alta.
create function private.guard_code() returns trigger language plpgsql set search_path='' as $$
begin
 if new.type='institutional' then
   new.commission_pct:=0; new.referred_trial_days:=30; new.referred_discount_pct:=20;
 end if;
 if tg_op='INSERT' then
   perform pg_advisory_xact_lock(871245);
   if exists(select from public.referral_codes where property_id=new.property_id or ambassador_id=new.ambassador_id)
   then raise invalid_parameter_value; end if;
 end if;
 return new;
end $$;
create trigger guard_code before insert or update on public.referral_codes for each row execute function private.guard_code();
update public.referral_codes set commission_pct=0 where type='institutional' and
 (commission_pct<>0 or referred_trial_days is distinct from 30 or referred_discount_pct<>20);
alter table public.referral_codes alter column commission_pct drop default;
insert into public.referral_codes(code,type,ambassador_id,label,commission_pct)
 select 'EMB-'||upper(left(replace(a.id::text,'-',''),16)),'ambassador',a.id,a.name,c.commission_pct
 from public.ambassadors a cross join private.referral_config c
 where not exists(select from public.referral_codes where ambassador_id=a.id);

alter function public.referral_admin(text,jsonb) rename to referral_admin_core;
revoke execute on function public.referral_admin_core(text,jsonb) from public,anon,authenticated;
create function public.referral_admin(op text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare res jsonb; aid uuid; cfg private.referral_config; c public.referral_codes;
begin
 if not private.is_admin() or auth.uid() is null then raise insufficient_privilege; end if;
 if op='reassign' then raise invalid_parameter_value; end if;
 if op='inbox' then return public.referral_admin_core(op,payload); end if;
 perform pg_advisory_xact_lock(871245);
 select * into strict cfg from private.referral_config;
 if op='code' and nullif(payload->>'id','') is null and payload->>'type'<>'property' then
   select * into c from public.referral_codes where ambassador_id=(payload->>'beneficiary')::uuid for update;
   -- Personalizar una sola vez el código automático antes de compartirlo.
   if found then
     if c.code<>'EMB-'||upper(left(replace(c.ambassador_id::text,'-',''),16))
       or exists(select from public.referrals where code_id=c.id)
       or exists(select from private.referral_requests where code_id=c.id)
       or exists(select from public.leads where codigo_referido=c.code)
     then raise invalid_parameter_value; end if;
     update public.referral_codes set code=private.ref_code(payload->>'code'),label=payload->>'label',
       type=(payload->>'type')::public.referrer_type,
       commission_pct=coalesce(nullif(payload->>'commission','')::numeric,cfg.commission_pct),
       referred_discount_pct=coalesce(nullif(payload->>'discount','')::numeric,0),
       referred_trial_days=nullif(payload->>'days','')::int where id=c.id;
     return 'true';
   end if;
 end if;
 res:=public.referral_admin_core(op,payload);
 if op='ambassador' and nullif(payload->>'id','') is null then
   aid:=(res#>>'{}')::uuid;
   insert into public.referral_codes(code,type,ambassador_id,label,commission_pct)
   values('EMB-'||upper(left(replace(aid::text,'-',''),16)),'ambassador',aid,trim(payload->>'name'),cfg.commission_pct);
 elsif op='config' then
   update public.referral_codes set commission_pct=(payload->>'commission')::numeric
   where type<>'institutional' and commission_pct=cfg.commission_pct and commission_pct<>(payload->>'commission')::numeric;
 end if;
 return res;
end $$;
revoke execute on function public.referral_admin(text,jsonb) from public,anon;
grant execute on function public.referral_admin(text,jsonb) to authenticated;

create function public.referral_rate() returns numeric language sql stable security definer set search_path='' as $$
 select commission_pct from private.referral_config
$$;
revoke execute on function public.referral_rate() from public,anon,authenticated;
grant execute on function public.referral_rate() to service_role;

-- Primera referencia válida por contacto, incluso en otra sesión.
create function private.lead_first_code() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and old.codigo_referido is not null then new.codigo_referido:=old.codigo_referido;
 elsif new.codigo_referido is not null then
   new.codigo_referido:=private.ref_code(new.codigo_referido);
   if not exists(select from public.referral_codes c where code=new.codigo_referido and private.valid_code(c))
   then raise invalid_parameter_value; end if;
 end if;
 return new;
end $$;
create trigger lead_first_code before insert or update of codigo_referido on public.leads
 for each row execute function private.lead_first_code();

create function private.request_first_code() returns trigger language plpgsql security definer set search_path='' as $$
declare tel text:='+'||regexp_replace(new.phone,'[^0-9]','','g'); c public.referral_codes; first_code uuid; new_code text;
begin
 perform pg_advisory_xact_lock(871245);
 select r.code_id into first_code from private.referral_requests r
 where r.email=new.email and r.code_id is not null order by r.created_at,r.id limit 1;
 select x.* into c from public.referral_codes x where x.id=coalesce(
   (select k.id from public.leads l join public.referral_codes k on k.code=l.codigo_referido where l.whatsapp=tel),
   first_code,new.code_id);
 if c.id is null then return new; end if;
 if tel!~'^\+[1-9][0-9]{7,14}$' or not private.valid_code(c) then raise invalid_parameter_value; end if;
 if exists(select from public.ambassadors a where a.id=c.ambassador_id and
   (a.email=new.email or regexp_replace(a.phone,'[^0-9]','','g')=substr(tel,2)))
 or exists(select from public.properties p join public.organizations o on o.id=p.organization_id
   where p.id=c.property_id and lower(o.billing_email)=new.email)
 or exists(select from public.members m join auth.users u on u.id=m.user_id where m.property_id=c.property_id
   and m.role='owner' and lower(u.email)=new.email) then raise invalid_parameter_value; end if;
 insert into public.leads(whatsapp,email,nombre_alojamiento,origen,codigo_referido)
 values(tel,new.email,new.name,'referido',c.code)
 on conflict(whatsapp) do update set codigo_referido=coalesce(public.leads.codigo_referido,excluded.codigo_referido)
 returning codigo_referido into strict new_code;
 select id into strict new.code_id from public.referral_codes where code=new_code;
 return new;
end $$;
create trigger request_first_code before insert on private.referral_requests for each row execute function private.request_first_code();

create function private.lock_attribution() returns trigger language plpgsql set search_path='' as $$
begin
 if old.code_id is distinct from new.code_id then raise invalid_parameter_value; end if;
 return new;
end $$;
create trigger lock_attribution before update of code_id on public.referrals for each row execute function private.lock_attribution();

-- Asociar el lead de la solicitud al crear la sede. Una alta manual con el
-- mismo correo respeta el primer código de la bandeja.
create or replace function public.platform_admin(op text,p uuid,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare res jsonb; req private.referral_requests; ref text:=nullif(trim(payload->>'ref'),''); days int;
begin
 res:=public.platform_without_ref(op,p,payload);
 if op in ('create','activate') then
   p:=(res#>>'{}')::uuid;
   insert into private.billing_identity values(p,nullif(lower(trim(payload->>'holder')),''),nullif(regexp_replace(payload->>'cuit','[^0-9]','','g'),''));
   perform pg_advisory_xact_lock(871245);
   if nullif(payload->>'request','') is not null then
     select * into strict req from private.referral_requests where id=(payload->>'request')::uuid and property_id is null
       and email=lower(trim(payload->>'email')) for update;
     select code into ref from public.referral_codes where id=req.code_id;
     update private.referral_requests set property_id=p where id=req.id;
     update public.leads set property_id=p where property_id is null and
       whatsapp='+'||regexp_replace(req.phone,'[^0-9]','','g') and codigo_referido=ref;
   else
     ref:=coalesce((select l.codigo_referido from public.leads l join public.referral_codes c on c.code=l.codigo_referido
       where lower(l.email)=lower(trim(payload->>'email')) and l.property_id is null and private.valid_code(c)
       order by l.created_at,l.id limit 1),ref);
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

-- Borradores creados por el bot. No volver a iniciar la prueba al publicar.
create function private.publish_referral() returns trigger language plpgsql security definer set search_path='' as $$
declare ref text; old_exp timestamptz;
begin
 select l.codigo_referido into ref from public.leads l
 join public.referral_codes c on c.code=l.codigo_referido and private.valid_code(c)
 where l.property_id=new.id order by l.created_at,l.id limit 1;
 if ref is not null and not exists(select from public.referrals where referred_property_id=new.id) then
   select expires_at into old_exp from public.organizations where property_id=new.id;
   perform private.attach_ref(new.id,ref,'link',false);
   update public.organizations o set expires_at=old_exp + make_interval(days=>r.trial_days-15),
     founder_until=case when o.founder_until is not null then old_exp + make_interval(days=>r.trial_days-15)+interval '12 months' end
   from public.referrals r where r.referred_property_id=new.id and o.property_id=new.id;
   update public.leads l set trial_fin=l.trial_inicio+r.trial_days from public.referrals r
     where r.referred_property_id=new.id and l.property_id=new.id and l.trial_inicio is not null;
 end if;
 return new;
end $$;
create trigger publish_referral after update of status on public.properties for each row
 when (old.status='draft' and new.status='active') execute function private.publish_referral();

-- El middleware sólo necesita saber si el código se puede usar.
create function public.referral_available(candidate text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.referral_codes c where c.code=candidate and private.valid_code(c))
$$;
revoke execute on function public.referral_available(text) from public;
grant execute on function public.referral_available(text) to anon,authenticated,service_role;

-- Registrar el vínculo sin replicar datos de contacto en el historial.
create function private.audit_lead_code() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.codigo_referido is not null and (tg_op='INSERT' or old.codigo_referido is distinct from new.codigo_referido
   or old.property_id is distinct from new.property_id) then
   insert into public.lead_eventos(lead_id,tipo,detalle)
   values(new.id,'referido',jsonb_build_object('codigo',new.codigo_referido,'alojamiento',new.property_id));
 end if;
 return null;
end $$;
create trigger audit_lead_code after insert or update of codigo_referido,property_id on public.leads
 for each row execute function private.audit_lead_code();
revoke execute on function private.audit_lead_code(),private.publish_referral(),private.guard_code(),
 private.audit_partner(),private.lead_first_code(),private.request_first_code(),private.lock_attribution() from public,anon,authenticated;
