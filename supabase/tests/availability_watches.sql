begin;
insert into auth.users(id) values ('20000000-0000-4000-8000-000000000001'),('20000000-0000-4000-8000-000000000002');
insert into members(property_id,user_id,role) select id,'20000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
insert into members(property_id,user_id,role) select id,'20000000-0000-4000-8000-000000000002','reception' from properties where slug='alma-calma';
do $$
declare
 p uuid:=(select id from properties where slug='alma-calma');
 d date:=private.dia_cordoba()+60; req jsonb;
 k text:=repeat('a',64); v jsonb; n int; h int; r record;
begin
 assert not has_function_privilege('anon','public.watch_counts(uuid,int)','execute');
 assert not has_function_privilege('authenticated','public.watch_create(jsonb,text)','execute');
 req:=jsonb_build_object('propertyId',p,'checkIn',d,'checkOut',d+4,'adults',2,'children',1,'babies',1,'pets',0,
   'name','Sol','email','sol@example.test','consent',true);
 assert not has_function_privilege('anon','public.watch_create(jsonb,text)','execute');
 assert has_function_privilege('service_role','public.watch_create(jsonb,text)','execute');
 assert watch_create(req,k)='invalid';
 req:=req||jsonb_build_object('ipHash',repeat('1',64));
 assert watch_create(req,k)='available';
 begin
   perform watch_create(req-'consent',k);
   raise exception 'Alta sin permiso';
 exception when invalid_parameter_value then null; end;
 insert into blocks(property_id,unit_id,check_in,check_out,reason)
   select p,id,d,d+1,'alerta' from units where property_id=p;
 select count(*) into n from bookings;
 select count(*) into h from holds;
 assert watch_create(req,k)='created';
 assert watch_create(req,repeat('b',64))='duplicate';
 assert watch_create(req||'{"email":"baja@example.test"}',repeat('c',64))='created';
 assert watch_create(req||'{"email":"vence@example.test"}',repeat('d',64))='created';
 perform set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002"}',true);
 begin
  perform watch_counts(p,1);
  raise exception 'Acceso de recepción';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000001"}',true);
 v:=watch_counts(p,1);
 assert v=jsonb_build_array(jsonb_build_object('check_in',d,'check_out',d+4,'waiting',3));
 begin
  perform watch_counts(gen_random_uuid(),1);
  raise exception 'Cruce entre alojamientos';
 exception when insufficient_privilege then null; end;
 perform private.check_watches();
 assert not exists(select from message_log where delivery_key like 'availability/%');
 delete from blocks where reason='alerta';
 update availability_watches set next_check=now();
 perform private.check_watches();
 perform private.check_watches();
 assert (select count(*) from message_log where delivery_key like 'availability/%')=3;
 assert not exists(select from message_log where delivery_key like 'availability/%' and (recipient<>'' or body<>''));
 perform watch_cancel(repeat('c',64));
 update availability_watches set check_in=private.dia_cordoba() where cancel_hash=repeat('d',64);
 assert watch_counts(p,1)#>>'{0,waiting}'='1';
 insert into blocks(property_id,unit_id,check_in,check_out,reason)
   select p,id,d,d+1,'alerta' from units where property_id=p;
 assert not exists(select from claim_mail_for_delivery() where event='Se liberaron tus fechas');
 delete from blocks where reason='alerta';
 update message_log set retry_at=now() where delivery_key like 'availability/%';
 select * into strict r from claim_mail_for_delivery() where event='Se liberaron tus fechas';
 assert r.recipient='sol@example.test' and r.body like '%{app}/alma-calma?desde=%&personas=2&ninos=1&bebes=1&mascotas=0%';
 update message_log set retry_at=now() where id=r.id;
 assert not exists(select from claim_mail_for_delivery() where event='Se liberaron tus fechas');
 assert watch_counts(p,1)='[]';
 assert (select count(*) from holds)=h and (select count(*) from bookings)=n;
 insert into blocks(property_id,unit_id,check_in,check_out,reason)
   select p,id,d,d+1,'alerta' from units where property_id=p;
 req:=req||jsonb_build_object('ipHash',repeat('2',64));
 for i in 1..10 loop
   req:=req||jsonb_build_object('email','ip'||i||'@example.test');
   assert watch_create(req,lpad(i::text,64,'0'))='created';
   if i<10 then assert watch_create(req,lpad((100+i)::text,64,'0'))='duplicate'; end if;
 end loop;
 req:=req||'{"email":"otro@example.test"}';
 assert watch_create(req,repeat('e',64))='limited';
 assert watch_create(req||jsonb_build_object('ipHash',repeat('3',64)),repeat('e',64))='created';
 update availability_watches set consent_at=now()-interval '1 hour' where email='ip1@example.test';
 assert watch_create(req,repeat('f',64))='duplicate';
 assert watch_create(req||'{"email":"nuevo@example.test"}',repeat('f',64))='created';
 -- Cambiar de IP no permite superar el límite independiente por correo.
 for i in 1..9 loop
   assert watch_create(req||jsonb_build_object('ipHash',repeat('4',64),'checkOut',d+4+i),lpad((200+i)::text,64,'0'))='created';
 end loop;
 assert watch_create(req||jsonb_build_object('ipHash',repeat('5',64),'checkOut',d+14),repeat('9',64))='limited';
end $$;
rollback;
