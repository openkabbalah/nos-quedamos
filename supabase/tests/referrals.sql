begin;
insert into auth.users(id,email,email_confirmed_at) values
('20000000-0000-4000-8000-000000000019','admin@test.ar',now()),
('20000000-0000-4000-8000-000000000020','partner@test.ar',now());
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000019","app_metadata":{"role":"superadmin"}}';
do $$
declare p uuid; b uuid; r uuid; c text; aid uuid; d jsonb; m text:=private.month_key(now());
 next_m text:=to_char((m||'-01')::date+interval '1 month','YYYY-MM');
begin
 aid:=(referral_admin('ambassador','{"email":"partner@test.ar","name":"Ali","cuit":"123"}')#>>'{}')::uuid;
 perform referral_admin('code',jsonb_build_object('type','ambassador','beneficiary',aid,'code','  ali  ','label','Ali'));
 begin
  perform platform_admin('create',null,'{"plan":"Base","name":"X","email":"partner@test.ar","slug":"autoref","ref":"ALI"}');
  raise exception 'Autorreferido';
 exception when invalid_parameter_value then null; end;
 begin
  perform platform_admin('create',null,'{"plan":"Base","name":"X","email":"otro@test.ar","slug":"autoref","ref":"ALI","cuit":"1-23"}');
  raise exception 'CUIT';
 exception when invalid_parameter_value then null; end;
 p:=(platform_admin('create',null,'{"plan":"Base","name":"Hotel A","email":"a@test.ar","slug":"hotel-a","ref":"ALI"}')#>>'{}')::uuid;
 update organizations set monthly=10005 where property_id=p;
 perform referral_admin('receipt',jsonb_build_object('id',p,'net',10005));
 perform referral_admin('receipt',jsonb_build_object('id',p,'net',10005));
 if (select count(*) from referral_ledger)<>1 or (select commission_cents from referral_ledger)<>3002 then raise exception 'Redondeo o duplicado'; end if;
 select code into strict c from referral_codes where property_id=p;
 b:=(platform_admin('create',null,jsonb_build_object('plan','Base','name','Hotel B','slug','hotel-b','email','b@test.ar','ref',c))#>>'{}')::uuid;
 begin
  perform referral_admin('reassign',jsonb_build_object('id',p,'code',(select code from referral_codes where property_id=b)));
  raise exception 'Recíproco';
 exception when invalid_parameter_value then null; end;
 update organizations set monthly=50000 where property_id=b;
 perform referral_admin('receipt',jsonb_build_object('id',b,'net',50000));
 if (select net from private.fee(p,next_m))<>0 or (select credit from private.fee(p,next_m))<>10005 then raise exception 'Tope'; end if;
 if (select credit from private.fee(p,to_char((m||'-01')::date+interval '2 months','YYYY-MM')))<>0 then raise exception 'Acumulación'; end if;
 r:=(platform_admin('create',null,'{"plan":"Base","name":"Hotel C","email":"c@test.ar","slug":"hotel-c","ref":"losreartes"}')#>>'{}')::uuid;
 if not exists(select from organizations where property_id=r and expires_at=now()+interval '30 days' and subscription_fee(r)=round(monthly*.8)) then raise exception 'Beneficio'; end if;
 perform referral_admin('receipt',jsonb_build_object('id',r,'net',subscription_fee(r)));
 d:=referral_dashboard('admin');
 if jsonb_array_length(d->'ledger')<>2 or jsonb_array_length(d->'receipts')<>3 then raise exception 'Historial'; end if;
 perform referral_admin('pay',jsonb_build_object('id',(select id from referral_ledger where kind='cash'),'note','Prueba'));
 if not exists(select from referral_ledger where status='paid' and paid_at is not null) then raise exception 'Liquidación'; end if;
 update private.platform_receipts set period=private.previous_month(m) where property_id=p;
 update referral_ledger set period=private.previous_month(m);
 update organizations set expires_at=now(),subscription_id='mp-test' where property_id=p;
 perform subscription_synced((select id from organizations where property_id=p),0);
 if not exists(select from private.platform_receipts where property_id=p and period=m and net_cents=0 and credit_cents=10005)
 or not exists(select from referral_ledger where status='applied') or (select count(*) from referral_ledger)<>2
 then raise exception 'Recibo enteramente cubierto'; end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000020"}';
do $$ declare d jsonb;
begin
 d:=referral_dashboard('ambassador');
 if jsonb_array_length(d->'ledger')<>1 or d#>>'{ledger,0,fee}' is not null or d#>>'{referrals,0,fee}' is not null or d::text like '%Hotel B%' then raise exception 'Fuga'; end if;
 begin perform referral_dashboard('admin'); raise exception 'Acceso admin'; exception when insufficient_privilege then null; end;
 begin perform referral_dashboard('owner',gen_random_uuid()); raise exception 'Acceso owner'; exception when insufficient_privilege then null; end;
 begin perform * from referral_codes; raise exception 'Lectura directa'; exception when insufficient_privilege then null; end;
end $$;
rollback;
