begin;
insert into auth.users(id) values('20000000-0000-4000-8000-000000000009');
set local role service_role;
do $$
declare
 data jsonb:='{"name":"Posada","slug":"preview","whatsapp":"5491111111111","types":[{"name":"Suite","capacity":2,"base_price":5000000,"units":["S1"]}]}';
 result jsonb:=private.create_demo(data);
 p uuid:=(result->>'id')::uuid; t uuid:=(result->>'demo_token')::uuid;
 req jsonb:=jsonb_build_object('propertyId',p,'checkIn',current_date+10,'checkOut',current_date+12,'adults',2,'children',0,'babies',0,'pets',0,'extras','[]'::jsonb);
 ref text:=booking_options(req)->0->>'ref';
begin
 if booking_page('preview') is not null or demo_page(t)->>'name' is distinct from 'Posada' or ref is null then raise exception 'Visibilidad'; end if;
 begin
 perform begin_checkout(req,ref,'{"name":"Ana","email":"a@example.test","phone":"+5491111111111"}');
 raise exception 'Hold demo';
 exception when insufficient_privilege then null; end;
 begin
 insert into waitlist(property_id,contact,guests,check_in,check_out) values(p,'a@example.test',2,current_date+10,current_date+12);
 raise exception 'Espera demo';
 exception when insufficient_privilege then null; end;
 begin
 insert into vouchers(property_id,code,buyer,recipient,amount,balance) values(p,'ABC','Ana','Ana',100,100);
 raise exception 'Voucher demo';
 exception when insufficient_privilege then null; end;
 begin
 insert into group_quotes(property_id,units,total,status) values(p,1,100,'requested');
 raise exception 'Grupo demo';
 exception when insufficient_privilege then null; end;
 perform set_config('test.demo',result::text,true);
 perform set_config('test.req',req::text,true);
 perform remove_demo((import_demo(data||'{"slug":"delete-me"}')->>'id')::uuid);
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000009","app_metadata":{"role":"superadmin"}}';
do $$
declare p uuid:=(current_setting('test.demo')::jsonb->>'id')::uuid;
begin
 if has_function_privilege('private.create_demo(jsonb)','execute') or platform_admin('list',null,'{}') @> jsonb_build_array(jsonb_build_object('id',p)) then raise exception 'Fuga demo'; end if;
 perform platform_admin('activate',p,'{"email":"owner@example.test"}');
 if not exists(select from organizations where property_id=p and expires_at=now()+interval '15 days' and monthly=3900000 and founder_number=1)
 or not exists(select from team_invites where property_id=p and role='owner') then raise exception 'Activación'; end if;
end $$;
set local role service_role;
do $$
declare req jsonb:=current_setting('test.req')::jsonb; t uuid:=(current_setting('test.demo')::jsonb->>'demo_token')::uuid;
begin
 if demo_page(t) is not null or booking_page('preview') is null then raise exception 'Publicación'; end if;
 perform begin_checkout(req,booking_options(req)->0->>'ref','{"name":"Ana","email":"a@example.test","phone":"+5491111111111"}');
end $$;
set local role authenticated;
do $$
declare id_created uuid;
begin
 for i in 2..11 loop
   id_created:=(platform_admin('create',null,jsonb_build_object('name','Sede','plan','Base','slug','sede-'||i,
    'email','owner@example.test','addon',i=10))#>>'{}')::uuid;
   if not exists(select from organizations where property_id=id_created and monthly=
     case when i=11 then 4900000 when i=10 then 6800000 else 3900000 end)
   then raise exception 'Precio incorrecto para activación %',i; end if;
 end loop;
 if platform_admin('demos',null,'{}')->>'founders'<>'10' then raise exception 'Cupo'; end if;
end $$;
reset role;
do $$
declare p uuid;
begin
 p:=(private.create_demo('{"name":"Vencida","slug":"vencida","types":[{"name":"A","capacity":2,"base_price":5000000,"units":["A1"]}]}')->>'id')::uuid;
 update properties set created_at=now()-interval '31 days' where id=p;
 perform private.expire_demos();
 if exists(select from properties where id=p) or exists(select from organizations where property_id=p)
 or not exists(select from private.demo_cleanup where property_id=p) then raise exception 'No eliminó la demo'; end if;
end $$;
rollback;
