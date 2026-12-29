begin;
insert into auth.users(id) values('20000000-0000-4000-8000-000000000001');
insert into members(property_id,user_id,role)
 select id,'20000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
 p uuid:=(select id from properties where slug='alma-calma');
 u uuid:=(select id from units where property_id=p and name='B3');
 t uuid:=(select unit_type_id from units where id=u);
 d date:=current_date+60;
begin
 perform panel_apply(p,jsonb_build_object('action','rate','type',t,'price','90000','min',3,'start',d,'end',d+5));
 if exists(select from jsonb_array_elements(quote(p,d,d+2,2)) o where o#>>'{units,0,typeId}'=t::text)
   then raise exception 'La reserva online ignoró el mínimo'; end if;
 if not exists(select from jsonb_array_elements(quote_manual(p,d,d+2,2)) o where o#>>'{units,0,typeId}'=t::text)
   then raise exception 'La carga manual no calculó'; end if;
 perform panel_apply(p,jsonb_build_object('action','create','unit',u,'start',d,'end',d+2,
    'name','Dos noches','adults',2,'channel','direct'));
 if exists(select from jsonb_array_elements(quote(p,d+3,d+5,2)) o where o#>>'{units,0,typeId}'=t::text)
   then raise exception 'El permiso quedó activo'; end if;
end $$;
rollback;
