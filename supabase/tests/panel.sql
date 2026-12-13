begin;
insert into auth.users(id) values('20000000-0000-4000-8000-000000000001'),('20000000-0000-4000-8000-000000000002');
insert into members(property_id,user_id,role)
  select id,'20000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
insert into members(property_id,user_id,role)
  select id,'20000000-0000-4000-8000-000000000002','reception' from properties where slug='alma-calma';
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
  p uuid:=(panel_properties()#>>'{0,id}')::uuid;
  d date:=current_date+15;
  a uuid; z uuid; bid uuid; v jsonb; block_id uuid; typ uuid;
begin
  select id,unit_type_id into strict a,typ from units where property_id=p and name='B1';
  select id into strict z from units where property_id=p and name='B2';
  bid:=panel_apply(p,jsonb_build_object('action','create','unit',a,'start',d,'end',d+2,
    'name','Ana','adults',2,'channel','direct'));
  v:=panel_detail(p,bid);
  if v->>'total' is distinct from '16000000' then raise exception 'Tarifa inicial'; end if;
  block_id:=panel_apply(p,jsonb_build_object('action','block','unit',z,'start',d,'end',d+2));
  begin
    perform panel_apply(p,v||jsonb_build_object('action','move','fromUnit',a,'unit',z));
    raise exception 'Se permitió una superposición';
  exception when exclusion_violation then null; end;
  perform panel_apply(p,jsonb_build_object('action','unblock','id',block_id));
  perform panel_apply(p,v||jsonb_build_object('action','move','fromUnit',a,'unit',z));
  perform panel_apply(p,jsonb_build_object('action','rate','type',typ,'price','95000','min',2,'start',d,'end',d+3));
  begin
    perform panel_apply(p,v||'{"action":"cancel"}');
    raise exception 'Se aceptó una versión vieja';
  exception when sqlstate 'P0403' then null; end;
  v:=panel_detail(p,bid);
  perform panel_apply(p,v||jsonb_build_object('action','move','fromUnit',z,'unit',z,'end',d+3));
  v:=panel_detail(p,bid);
  if v->>'total' is distinct from '25500000' or v#>>'{units,0,name}' is distinct from 'B2'
    then raise exception 'La extensión cambió precios congelados o perdió la unidad'; end if;
  if panel_window(p,d,d+10)#>>'{bookings,0,name}' is distinct from 'Ana' then raise exception 'Falta la barra'; end if;
  perform panel_apply(p,v||'{"action":"payment","method":"cash","amount":"5000"}');
  v:=panel_detail(p,bid);
  if v->>'paid' is distinct from '500000' then raise exception 'Falta pago'; end if;
  perform panel_apply(p,v||'{"action":"cancel"}');
  if (select count(*) from audit_log where entity_id=bid and entity='calendar' and actor_id=auth.uid())<>5
    then raise exception 'Faltan eventos en auditoría'; end if;
  if exists(select from booking_units where booking_id=bid and status<>'cancelled')
    then raise exception 'Asignación activa'; end if;
  perform panel_apply(p,jsonb_build_object('action','block','unit',z,'start',d,'end',d+2));
  perform set_config('request.jwt.claims','{"sub":"20000000-0000-4000-8000-000000000002"}',true);
  begin
    perform panel_apply(p,jsonb_build_object('action','rate','type',typ,'price','5','min',1,'start',d,'end',d));
    raise exception 'Recepción editó tarifas';
  exception when insufficient_privilege then null; end;
  begin
    perform panel_window(gen_random_uuid(),d,d+1);
    raise exception 'Lectura de otra sede';
  exception when insufficient_privilege then null; end;
end;
$$;
rollback;
