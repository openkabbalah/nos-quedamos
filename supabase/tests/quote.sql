begin;

-- Las cotizaciones pasan por el servidor, incluso para visitantes sin cuenta.
do $$
declare signature constant text := 'public.quote(uuid,date,date,integer,integer,integer,integer,jsonb,text,uuid)';
begin
  if has_function_privilege('anon',signature,'execute')
    or has_function_privilege('authenticated',signature,'execute')
    or not has_function_privilege('service_role',signature,'execute') then
    raise exception 'Permisos de quote incorrectos';
  end if;
end;
$$;

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
do $$
declare
  p constant uuid := '10000000-0000-4000-8000-000000000001';
  d date := (now() at time zone 'America/Argentina/Cordoba')::date + 7;
  other uuid := gen_random_uuid();
  activity uuid := gen_random_uuid();
  slot uuid := gen_random_uuid();
  guest uuid := gen_random_uuid();
  voucher uuid := gen_random_uuid();
  options jsonb;
  items jsonb;
begin
  insert into public.properties(id,organization_id,name,slug)
    select other,organization_id,'Segunda sede','segunda-sede' from public.properties where id=p;
  insert into public.promotions(property_id,name,kind,percent,conditions)
    values(other,'Exclusiva','long_stay',100,'{"min_nights":1}');
  insert into public.extras(id,property_id,name,kind,price)
    values(activity,other,'Visita','slot',100000);
  items := jsonb_build_array(jsonb_build_object('id',activity,'slotId',slot,'quantity',2));
  begin
    perform public.quote(p,d,d+1,2,p_extras=>items);
    raise exception 'Se cotizó un extra de otro alojamiento';
  exception when invalid_parameter_value then null; end;
  update public.extras set property_id=p where id=activity;
  insert into public.extra_slots(id,property_id,extra_id,starts_at,capacity,occupied)
    values(slot,p,activity,(d+time '12:00') at time zone 'America/Argentina/Cordoba',3,1);
  options := public.quote(p,d,d+1,2,p_extras=>items);
  if options#>>'{0,total}' is distinct from '8200000' then
    raise exception 'Precio o aislamiento incorrectos: %', options;
  end if;
  update public.extra_slots set occupied=2 where id=slot;
  begin
    perform public.quote(p,d,d+1,2,p_extras=>items);
    raise exception 'Se superó el cupo';
  exception when invalid_parameter_value then null; end;

  insert into public.guests(id,property_id,name) values(guest,p,'Ejemplo');
  insert into public.coupons(id,property_id,code,amount,max_per_guest,travel_from,travel_until)
    values(voucher,p,'UNICO',200000,1,d,d+1);
  options := public.quote(p,d,d+2,2,p_coupon=>'UNICO',p_guest_id=>guest);
  if options#>>'{0,couponStatus}' is distinct from 'applied' then
    raise exception 'No se aplicó el cupón válido';
  end if;
  insert into public.bookings(property_id,code,guest_id,coupon_id,check_in,check_out,total,deposit,balance)
    values(p,'USADO',guest,voucher,d,d+2,15800000,3160000,12640000);
  options := public.quote(p,d,d+2,2,p_coupon=>'UNICO',p_guest_id=>guest);
  if options#>>'{0,couponStatus}' is distinct from 'ineligible' then
    raise exception 'No se respetó el límite por huésped';
  end if;
  update public.guests set email='rosa@example.test' where id=guest;
  insert into public.guests(property_id,email,name) values(p,'ROSA@example.test','Rosa') returning id into guest;
  begin
    insert into public.bookings(property_id,code,guest_id,coupon_id,check_in,check_out,total,deposit,balance)
      values(p,'SEGUNDO',guest,voucher,d,d+2,15800000,3160000,12640000);
    raise exception 'El cupón pudo reutilizarse con otra ficha';
  exception when raise_exception then
    if sqlerrm<>'Límite de cupón alcanzado' then raise; end if;
  end;
  update public.properties set min_advance_days=8 where id=p;
  if public.quote(p,d,d+1,2) <> '[]' then raise exception 'Falta anticipación'; end if;
end;
$$;
rollback;

begin;
do $$
declare
 p uuid:=(select id from properties where slug='alma-calma');
 plan uuid; d date:='2099-02-01';
begin
 insert into rate_plans(property_id,name) values(p,'Directo') returning id into plan;
 update properties set active_plan_id=plan where id=p;
 insert into rates(property_id,rate_plan_id,unit_type_id,day,price,closed_departure)
 select p,plan,id,d+1,9000000,true from unit_types where property_id=p;
 if not (booking_calendar(p,d) ? d::text) or jsonb_array_length(quote(p,d,d+2,2))<>2
   or booking_calendar(p,d,d) ? (d+1)::text or not (booking_calendar(p,d,d) ? (d+2)::text)
 then raise exception 'Llegada con primera salida cerrada'; end if;
 update rates set min_nights=3 where rate_plan_id=plan;
 insert into rates(property_id,rate_plan_id,unit_type_id,day,price,closed)
 select p,plan,id,d+2,9000000,true from unit_types where property_id=p;
 if booking_calendar(p,d) ? d::text then raise exception 'Mínimo intermedio cruza cierre'; end if;
 update rates set closed=false,closed_arrival=true where rate_plan_id=plan;
 if not (booking_calendar(p,d) ? d::text) or booking_calendar(p,d) ? (d+1)::text
 then raise exception 'Restricción exclusiva de entrada'; end if;
 insert into seasons(property_id,unit_type_id,name,starts_on,ends_on,price,arrival_days)
 select p,id,'Restricción de llegada',d,d+2,7000000,array[extract(isodow from d+1)::smallint]
 from unit_types where property_id=p;
 if booking_calendar(p,d) ? d::text then raise exception 'Entrada prohibida por temporada'; end if;
 update seasons set arrival_days=array[extract(isodow from d)::smallint] where property_id=p;
 if booking_calendar(p,d)->>d::text is distinct from '7000000' then raise exception 'Precio o entrada de temporada'; end if;
 insert into blocks(property_id,unit_id,check_in,check_out,reason)
 select p,id,d+i,d+i+1,'Prueba' from units cross join lateral
 (select case when name in ('B1','B3') then 0 else 2 end as i) s where property_id=p;
 if booking_calendar(p,d) ? d::text then raise exception 'Se mezclaron unidades'; end if;
end $$;
rollback;
