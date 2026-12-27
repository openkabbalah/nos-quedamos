-- El panel de superadmin ya lee to_jsonb de las solicitudes pendientes.
alter table private.referral_requests add column answers jsonb
 check (answers is null or jsonb_typeof(answers)='object');

create or replace function public.referral_public(op text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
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
   insert into private.referral_requests(email,name,phone,code_id,answers) values(email_addr,payload->>'name',payload->>'phone',c.id,payload->'answers');
 else raise invalid_parameter_value; end if;
 return 'true';
end $$;
revoke execute on function public.referral_public(text,jsonb) from public,anon,authenticated;
grant execute on function public.referral_public(text,jsonb) to service_role;
