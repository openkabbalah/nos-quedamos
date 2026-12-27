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
 if not exists(select from organizations where property_id=r and expires_at=now()+interval '30 days' and subscription_fee(r)=case when founder_number is null then round(monthly*.8) else monthly end) then raise exception 'Beneficio'; end if;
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
do $$
declare partner uuid; code1 text; other uuid; request_id uuid; client_id uuid; inst uuid; info jsonb;
begin
 partner:=(referral_admin('ambassador','{"name":"Foto","email":"foto@test.ar","phone":"5491100000001"}')#>>'{}')::uuid;
 select code into strict code1 from referral_codes where ambassador_id=partner;
 perform referral_admin('config','{"commission":12.25,"cap":100,"days":15}');
 assert referral_rate()=12.25;
 assert (select commission_pct=12.25 from referral_codes where ambassador_id=partner);
 assert (select commission_cents=3002 from referral_ledger where kind='cash');
 begin
   perform referral_public('register',jsonb_build_object('code',code1,'email','foto@test.ar','name','Foto','phone','5491100000002'));
   raise exception 'Autorreferencia por email';
 exception when invalid_parameter_value then null; end;
 perform referral_public('register',jsonb_build_object('answers',jsonb_build_object('units','3'),'code',code1,'email','contacto@test.ar','name','Hotel Norte','phone','5491100000002'));
 perform referral_public('register','{"code":"LOSREARTES","email":"contacto@test.ar","name":"Hotel Norte","phone":"+54 9 11 0000 0002"}');
 update leads set codigo_referido='LOSREARTES' where whatsapp='+5491100000002';
 assert (select codigo_referido=code1 from leads where whatsapp='+5491100000002');
 assert (select count(*) filter(where answers is null)=1 and count(*) filter(where answers->>'units'='3')=1 from private.referral_requests where email='contacto@test.ar');
 assert (select count(distinct code_id)=1 from private.referral_requests where email='contacto@test.ar');
 select id into request_id from private.referral_requests where email='contacto@test.ar' limit 1;
 client_id:=(platform_admin('create',null,jsonb_build_object('plan','Base','name','Hotel Norte','email','contacto@test.ar','slug','hotel-norte','request',request_id,'ref','LOSREARTES'))#>>'{}')::uuid;
 assert (select property_id=client_id from leads where whatsapp='+5491100000002');
 assert (select c.code=code1 from referrals r join referral_codes c on c.id=r.code_id where r.referred_property_id=client_id);
 begin
  perform referral_admin('reassign',jsonb_build_object('id',client_id,'code','LOSREARTES'));
  raise exception 'Reasignación';
 exception when invalid_parameter_value then null; end;
 begin
  perform referral_admin('code',jsonb_build_object('type','ambassador','beneficiary',partner,'code','OTRO','label','Otro'));
  raise exception 'Código duplicado';
 exception when invalid_parameter_value then null; end;
 inst:=(referral_admin('ambassador','{"name":"Cámara","email":"camara@test.ar"}')#>>'{}')::uuid;
 perform referral_admin('code',jsonb_build_object('type','institutional','beneficiary',inst,'code','CAMARA','label','Convenio','commission',50));
 assert (select commission_pct=0 and referred_trial_days=30 and referred_discount_pct=20 from referral_codes where code='CAMARA');
 assert exists(select from private.referral_audit where entidad='referral_ledger' and despues->>'status'='paid' and actor=auth.uid());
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
