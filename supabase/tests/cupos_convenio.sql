begin;
insert into auth.users(id,email,email_confirmed_at) values
('20000000-0000-4000-8000-000000000031','admin-cupos@test.ar',now());
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000031","app_metadata":{"role":"superadmin"}}';
do $$
declare a uuid; p uuid; r uuid; antes int;
begin
 a:=(referral_admin('ambassador','{"email":"turismo@test.ar","name":"Convenio de prueba","cuit":"987"}')#>>'{}')::uuid;
 perform referral_admin('code',jsonb_build_object('type','institutional','beneficiary',a,'code','CONVENIO','label','Convenio'));
 select count(*) into antes from organizations where founder_number is not null;
 p:=(platform_admin('create',null,'{"plan":"Base","name":"Con convenio","email":"uno@test.ar","slug":"con-convenio","ref":"CONVENIO"}')#>>'{}')::uuid;
 if not exists(select from organizations where property_id=p and founder_number is null and founder_until is null
   and monthly=private.plan_price(false,false) and subscription_fee(p)=round(monthly*.8))
   or (select count(*) from organizations where founder_number is not null)<>antes
 then raise exception 'El convenio consumió un cupo fundador'; end if;
 if antes<10 then
  r:=(platform_admin('create',null,'{"plan":"Base","name":"Reartes","email":"dos@test.ar","slug":"reartes-cupo","ref":"LOSREARTES"}')#>>'{}')::uuid;
  if not exists(select from organizations where property_id=r and founder_number is not null)
  then raise exception 'Los Reartes cambió'; end if;
 end if;
end $$;
rollback;
