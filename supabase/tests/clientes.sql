begin;
insert into auth.users(id) values
 ('20000000-0000-4000-8000-000000000001'),('20000000-0000-4000-8000-000000000002'),
 ('20000000-0000-4000-8000-000000000003');
insert into properties(id,organization_id,name,slug)
 select '30000000-0000-4000-8000-000000000002',organization_id,'Otra sede','otra-sede' from properties where slug='alma-calma';
insert into members(property_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','reception'),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','owner'),
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003','housekeeping');
insert into guests(property_id,id,name) values ('30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','Privado');
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
 p uuid:='10000000-0000-4000-8000-000000000001';
 other uuid:='30000000-0000-4000-8000-000000000002';
 foreign_guest uuid:='40000000-0000-4000-8000-000000000002';
 g uuid; r jsonb; cmd jsonb; booking uuid;
begin
 r:=save_guests(p,'[{"name":"Eva","phone":"5493515550101","dni":"30000001","email":"eva@test.ar"},{"name":"Dup","dni":"30000001"},{"name":"Dup","email":"EVA@test.ar"},{"name":"Dup","phone":"5493515550101"}]');
 if r->>'saved'<>'1' or jsonb_array_length(r->'duplicates')<>3 then raise exception 'Duplicados %',r; end if;
 g:=(panel_guests(p)#>>'{0,guest}')::uuid;
 if g is null or jsonb_array_length(panel_report(p)->'rows')<>0 then raise exception 'Directorio'; end if;
 perform save_guests(p,'[{"name":"Eva Sol","notes":"prueba"}]',g);
 if panel_guests(p)#>>'{0,name}'<>'Eva Sol' then raise exception 'Edición'; end if;
 if exists(select from guests where property_id=other) then raise exception 'Fuga RLS'; end if;
 begin perform panel_guests(other); raise exception 'Lectura cruzada'; exception when insufficient_privilege then null; end;
 begin perform save_guests(p,jsonb_build_array(jsonb_build_object('name','X','guest_id',foreign_guest))); raise exception 'Referencia externa'; exception when invalid_parameter_value then null; end;
 begin perform save_guests(other,'[{"name":"X"}]'); raise exception 'Importación cruzada'; exception when insufficient_privilege then null; end;
 begin perform save_guests(p,'[{"name":"X"}]',foreign_guest); raise exception 'Edición cruzada'; exception when insufficient_privilege then null; end;
 begin perform save_guests(p,'[{"name":"Primera"},{"name":""}]'); raise exception 'Lote inválido'; exception when invalid_parameter_value then null; end;
 cmd:=jsonb_build_object('action','create','channel','direct','name','Eva Sol','unit',(select id from units where property_id=p and name='B1'),'start',current_date+15,'end',current_date+16);
 begin perform panel_apply(p,cmd||jsonb_build_object('guest_id',foreign_guest)); raise exception 'Reserva cruzada'; exception when insufficient_privilege then null; end;
 booking:=panel_apply(p,cmd||jsonb_build_object('guest_id',g));
 if (select guest_id from bookings where id=booking) is distinct from g or jsonb_array_length(panel_guests(p))<>1 then raise exception 'Vinculación'; end if;
end $$;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000003"}';
do $$
begin
 perform save_guests('10000000-0000-4000-8000-000000000001','[{"name":"No autorizado"}]');
 raise exception 'Permiso de limpieza';
exception when insufficient_privilege then null; end $$;
rollback;
