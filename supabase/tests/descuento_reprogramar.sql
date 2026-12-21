begin;
insert into auth.users(id) values('20000000-0000-4000-8000-000000000001');
insert into members(property_id,user_id,role)
 select id,'20000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
 p uuid:=(select id from properties where slug='alma-calma');
 u uuid:=(select id from units where property_id=p and name='B3');
 d date:=current_date+30;
 pr uuid; otro uuid; c uuid; b uuid; mover jsonb; precio bigint:=11999990;
begin
 update unit_types set base_price=precio where id=(select unit_type_id from units where id=u);
 insert into promotions(property_id,name,kind,percent,conditions)
 values(p,'5 noches o más 10 %','long_stay',10,'{"min_nights":5}') returning id into pr;
 b:=panel_apply(p,jsonb_build_object('action','create','unit',u,'start',d,'end',d+7,
    'name','Prueba','adults',2,'channel','direct'));
 mover:=jsonb_build_object('action','move','fromUnit',u,'unit',u);
 if not exists(select from bookings where id=b and promotion_id=pr and discount=8399993 and deposit=15120000)
   then raise exception 'Descuento inicial'; end if;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+1));
 if not exists(select from bookings where id=b and total=precio and balance=precio and deposit=2400000
   and promotion_id is null and discount=0) then raise exception '7 a 1 sin cobros'; end if;
 update properties set deposit_percent=100 where id=p;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+3));
 if not exists(select from bookings where id=b and deposit=total and total=precio*3)
   then raise exception 'El redondeo de la seña superó el total'; end if;
 update properties set deposit_percent=20 where id=p;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+7));
 insert into payments(property_id,booking_id,amount,method,status,receipt)
 values(p,b,15120000,'transfer','pending','comprobante');
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+3));
 if not exists(select from bookings where id=b and promotion_id is null and discount=0
   and total=35999970 and balance=35999970 and deposit=7200000)
   or not exists(select from payments where booking_id=b and status='pending' and amount=15120000 and receipt='comprobante') then raise exception '7 a 3 noches'; end if;
 if not exists(select from audit_log where entity_id=b and action='move'
   and after_data->>'description' like '%Promoción quitada%') then raise exception 'Historia'; end if;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+7));
 if not exists(select from bookings where id=b and promotion_id=pr and discount=8399993 and total=75599937)
   then raise exception '3 a 7 noches'; end if;
 insert into promotions(property_id,name,kind,amount,conditions)
 values(p,'Fija','long_stay',9000000,'{"min_nights":6}') returning id into otro;
 insert into coupons(property_id,code,percent,uses,max_uses,max_per_guest,stackable)
 values(p,'ALMA',15,1,1,1,false) returning id into c;
 update bookings set coupon_id=c where id=b;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+6));
 if not exists(select from bookings where id=b and promotion_id is null and coupon_id=c and discount=10799991)
   or (select uses from coupons where id=c)<>1 then raise exception 'Cupón no combinable con único uso reservado'; end if;
 update coupons set percent=5 where id=c;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+7));
 if not exists(select from bookings where id=b and promotion_id=otro and coupon_id is null and discount=9000000)
   or (select uses from coupons where id=c)<>0 then raise exception 'Mejor promoción y reintegro'; end if;
 update coupons set stackable=true,uses=1,minimum_amount=50000000 where id=c;
 update bookings set coupon_id=c where id=b;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+6));
 if not exists(select from bookings where id=b and promotion_id=otro and coupon_id=c
    and discount=9000000+round((precio*6-9000000)*0.05)) then raise exception 'Acumulación'; end if;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+3));
 if not exists(select from bookings where id=b and coupon_id is null and discount=0)
    or (select uses from coupons where id=c)<>0 then raise exception 'Mínimo del cupón'; end if;
 insert into payments(property_id,booking_id,amount,method,status) values(p,b,1000000,'cash','paid');
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+1));
 if not exists(select from bookings where id=b and total=precio and balance=precio-1000000 and deposit=7200000)
 then raise exception 'Una noche con pago parcial'; end if;
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+3));
 if not exists(select from bookings where id=b and balance=precio*3-1000000 and deposit=7200000)
 then raise exception 'Tres noches con pago parcial'; end if;
 insert into payments(property_id,booking_id,amount,method,status) values(p,b,precio*4-1000000,'mercadopago','approved');
 perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+4));
 if not exists(select from bookings where id=b and balance=0 and total=precio*4 and discount=0)
   then raise exception 'Pago total sin descuento'; end if;
 begin
   perform panel_apply(p,panel_detail(p,b)||mover||jsonb_build_object('end',d+3));
   raise exception 'Aceptó un total inferior al cobrado';
 exception when raise_exception then if sqlerrm<>'Importe inferior al cobrado' then raise; end if; end;
 if not exists(select from bookings where id=b and check_out=d+4 and balance=0)
   then raise exception 'Falló la reversión'; end if;
 begin
   update bookings set discount=1 where id=b;
   raise exception 'Aceptó descuento sin origen';
 exception when check_violation then null; end;
 begin
   update bookings set promotion_id=pr,discount=precio*4+1 where id=b;
   set constraints all immediate;
   raise exception 'Aceptó descuento superior al alojamiento';
 exception when check_violation then null; end;
 -- Un registro históricamente inconsistente que sí satisface los CHECK monetarios.
 insert into bookings(property_id,code,check_in,check_out,total,deposit,balance,status,promotion_id,discount)
 values(p,'ERROR',d+10,d+12,precio,0,0,'confirmed',pr,1) returning id into b;
 insert into booking_units(property_id,booking_id,unit_id,nightly_prices) values(p,b,u,array[precio,precio]);
 begin
   update booking_units set nightly_prices='{0,0}' where booking_id=b;
   set constraints all immediate;
   raise exception 'No se validó el cambio de precios';
 exception when check_violation then null; end;
end $$;
set constraints all immediate;
set local role authenticated;
do $$ begin
 if exists(select from auditoria_reservas) then raise exception 'Un dueño pudo auditar'; end if;
end $$;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001","app_metadata":{"role":"superadmin"}}';
do $$ begin
 if (select count(*) from auditoria_reservas where codigo='ERROR')<>3
    or exists(select from auditoria_reservas where codigo<>'ERROR') then raise exception 'Auditoría incorrecta'; end if;
end $$;
rollback;
