begin;
insert into auth.users(id,email,email_confirmed_at) values
('20000000-0000-4000-8000-000000000009','fer@example.test',now()),
('20000000-0000-4000-8000-000000000008','owner@example.test',now());
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000009","app_metadata":{"role":"superadmin"}}';
do $$
declare p uuid; started timestamptz:=clock_timestamp();
begin
 p:=(platform_admin('create',null,'{"name":"Río","slug":"rio","plan":"Base","monthly":"900000","email":"owner@example.test","units":[{"unit":"A","type":"Suite","capacity":2,"price":5000000}]}')#>>'{}')::uuid;
 perform platform_admin('import',p,'{"rows":[{"unit":"A","name":"Ana","code":"R1","adults":1,"check_in":"2027-01-20","check_out":"2027-01-23","total":"15000001","paid":"4000000","channel":"direct","status":"confirmed"}]}');
 perform platform_admin('view',p,'{"reason":"Caso 42"}');
 if not exists(select from audit_log where property_id=p and actor_id=auth.uid() and action='view')
 or exists(select from message_log where property_id=p)
 or not exists(select from organizations where property_id=p and expires_at=now()+interval '30 days')
 or clock_timestamp()-started>interval '10 minutes' then raise exception 'Alta o auditoría'; end if;
 raise notice 'Alta e importación %',clock_timestamp()-started;
end $$;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000008"}';
select accept_team();
do $$
begin
 if (select count(*) from properties)<>1 or (select count(*) from bookings)<>1 or exists(select from units where name<>'A')
 then raise exception 'Aislamiento'; end if;
 begin
  perform platform_admin('list',null,'{}');
  raise exception 'Acceso indebido';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
update organizations set subscription_id='test',expires_at=now()-interval '1 day' where name='Río';
do $$ begin
 if booking_page('rio') is null then raise exception 'Falta gracia'; end if;
end $$;
set local role authenticated;
do $$ begin
 begin
 update properties set name='Otro' where slug='rio';
 raise exception 'No bloqueó';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
update organizations set expires_at=now()-interval '8 days' where name='Río';
do $$ begin
 if booking_page('rio') is not null then raise exception 'Gracia excedida'; end if;
 perform platform_credit('test','123',now());
 perform platform_credit('test','123',now());
 if booking_page('rio') is null or (select count(*) from private.platform_receipts)<>1 then raise exception 'Reactivación'; end if;
end $$;
rollback;
