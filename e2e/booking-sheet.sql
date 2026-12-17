-- Reserva ilustrativa fuera del rango del calendario operativo.
do $$
declare
  p uuid := '10000000-0000-4000-8000-000000000001';
  b uuid := '30000000-0000-4000-8000-000000000015';
  other uuid := '40000000-0000-4000-8000-000000000015';
  g uuid;
begin
  insert into guests(property_id,name,email,whatsapp,dni,notes)
    values(p,'Clara Molina','clara@example.test','5490000000123','00000000','Prefiere una unidad cerca del jardín.') returning id into g;
  insert into bookings(id,property_id,guest_id,code,status,check_in,check_out,adults,children,babies,pets,total,discount,deposit,balance,notes)
    values(b,p,g,'AC-7284','confirmed','2033-09-12','2033-09-14',5,2,1,1,59000000,1000000,11800000,39000000,'Llegan después de las 17 h. Preparar la cuna.');
  insert into booking_units(property_id,booking_id,unit_id,nightly_prices)
    select p,b,u.id,array[t.base_price,t.base_price] from units u join unit_types t on t.id=u.unit_type_id
    where u.property_id=p and u.name in ('B1','B2','B3');
  insert into extras(property_id,name,kind,price) values(p,'Cuna','stay',500000);
  insert into booking_extras(property_id,booking_id,extra_id,quantity,price)
    select p,b,id,case when kind='night' then 2 else 1 end,price from extras where property_id=p;
  insert into payments(property_id,booking_id,method,status,amount,created_at) values
    (p,b,'transfer','paid',10000000,'2033-08-04 13:00Z'),(p,b,'mercadopago','approved',6000000,'2033-08-08 15:00Z'),
    (p,b,'card','paid',4000000,'2033-08-14 15:30Z'),(p,b,'transfer','pending',2000000,'2033-08-18 18:00Z');
  insert into properties(id,organization_id,name,slug) select other,organization_id,'Privado','privado' from properties where id=p;
  insert into bookings(id,property_id,code,check_in,check_out,total,deposit,balance)
    values('50000000-0000-4000-8000-000000000015',other,'PRIVADO','2033-09-12','2033-09-13',0,0,0);
end $$;
