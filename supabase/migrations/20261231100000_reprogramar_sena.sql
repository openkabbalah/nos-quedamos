create or replace function private.reschedule(b public.bookings,src uuid,dst uuid,d1 date,d2 date)
returns void language plpgsql set search_path='' as $$
declare
  lines public.booking_units[];
  line public.booking_units;
  t public.unit_types;
  prices bigint[];
  capacity_sum integer:=0;
  lodging bigint:=0;
  types uuid[]:='{}';
  coupon_code text;
  ahorro record;
  paid bigint;
  porcentaje numeric;
  extras_total bigint;
  pet_total bigint;
  old_n integer:=b.check_out-b.check_in;
  n integer:=d2-d1;
  next_total bigint;
  target uuid;
begin
  if n is null or n<1 or n>366 or dst is null or not exists(
    select from public.booking_units where booking_id=b.id and unit_id=src)
    then raise invalid_parameter_value; end if;
  if exists(select from public.booking_extras e join public.extra_slots s on e.slot_id=s.id
      where e.booking_id=b.id and (s.starts_at at time zone 'America/Argentina/Cordoba')::date
        not between d1 and d2-1) then raise exception 'Turno fuera de la estadía'; end if;
  select array_agg(u order by unit_id) into lines from public.booking_units u where booking_id=b.id;
  delete from public.booking_units where booking_id=b.id;
  update public.bookings set check_in=d1,check_out=d2 where id=b.id;
  foreach line in array lines loop
    target:=case when line.unit_id=src then dst else line.unit_id end;
    select ut.* into strict t from public.units u join public.unit_types ut on ut.id=u.unit_type_id
      where u.id=target and u.property_id=b.property_id and u.cleaning_status<>'out_of_service';
    capacity_sum:=capacity_sum+t.capacity;
    select array_agg(case
      when n=old_n then line.nightly_prices[day-d1+1]
      when day>=b.check_in and day<b.check_out then line.nightly_prices[day-b.check_in+1]
      else price+case when cardinality(lines)=1 then
        greatest(0,b.adults+b.children-coalesce(t.included_guests,t.capacity))*t.extra_guest_price
        else 0 end end order by day) filter(where day<d2)
    into prices from private.panel_days(b.property_id,d1,d2) where type_id=t.id
    having bool_and(case when day=d2 then not no_departure
      else not closed and minimum<=n and (day<>d1 or not no_arrival) end);
    if prices is null or array_position(prices,null) is not null then
      raise exception 'Restricción de tarifa' using errcode='P0401'; end if;
    lodging:=lodging+(select sum(v) from unnest(prices) v);
    types:=array_append(types,t.id);
    insert into public.booking_units(id,created_at,property_id,booking_id,unit_id,nightly_prices)
      values(line.id,line.created_at,b.property_id,b.id,target,prices);
  end loop;
  if capacity_sum<b.adults+b.children then raise exception 'Capacidad insuficiente' using errcode='P0402'; end if;
  select coalesce(sum(be.price*be.quantity*case e.kind
      when 'night' then n when 'person' then b.adults+b.children else 1 end),0)
    into extras_total from public.booking_extras be join public.extras e on e.id=be.extra_id
    where be.booking_id=b.id;
  select pet_fee*b.pets*case when pet_per_night then n else 1 end,deposit_percent
     into pet_total,porcentaje from public.properties where id=b.property_id;

  select c.code into coupon_code from public.coupons c
    where c.id=b.coupon_id and c.property_id=b.property_id for update;
  select * into strict ahorro from private.descuentos_reserva(
    b.property_id,d1,d2,lodging,types,coupon_code,b.guest_id,b.id);
  next_total:=lodging-ahorro.promo_discount-ahorro.coupon_discount+extras_total+pet_total;
  select coalesce(sum(amount),0) into paid from public.payments
    where booking_id=b.id and status in ('paid','approved');
  if next_total<paid then
    raise exception 'Importe inferior al cobrado'; end if;
  if b.coupon_id is not null and ahorro.coupon_discount=0 then
    update public.coupons set uses=uses-1 where id=b.coupon_id and uses>0;
  end if;
  update public.bookings set total=next_total,balance=greatest(0,next_total-paid),
    -- Sólo lo efectivamente cobrado limita el movimiento. Los comprobantes
    -- pendientes se conservan íntegros para la revisión del dueño.
    deposit=case when paid=0 then
      least(next_total,round(next_total*porcentaje/1000000)*10000)::bigint
      else least(b.deposit,next_total) end,
    promotion_id=case when ahorro.promo_discount>0 then ahorro.promotion_id end,
    coupon_id=case when ahorro.coupon_discount>0 then b.coupon_id end,
    discount=ahorro.promo_discount+ahorro.coupon_discount
    where id=b.id;
end;
$$;
