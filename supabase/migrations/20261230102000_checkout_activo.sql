-- Verificar la publicación bajo el mismo bloqueo que protege la asignación.
create or replace function public.begin_checkout_core(p_request jsonb,p_ref text,p_contact jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  p public.properties;
  d1 date := (p_request->>'checkIn')::date;
  d2 date := (p_request->>'checkOut')::date;
  chosen jsonb;
  line jsonb;
  item jsonb;
  guest uuid;
  b public.bookings;
  coupon uuid;
  deadline timestamptz;
  secret uuid;
  u uuid;
  assigned integer;
  qty integer;
  surcharge bigint;
  prices bigint[];
begin
  if nullif(trim(p_contact->>'name'),'') is null
    or coalesce(p_contact->>'email','') !~ '^[^ @]+@[^ @]+[.][^ @]+$'
    or coalesce(p_contact->>'phone','') !~ '^[+][0-9]{7,15}$' then
    raise exception 'Contacto inválido';
  end if;
  select * into strict p from public.properties where id=(p_request->>'propertyId')::uuid for update;
  if p.status is distinct from 'active' then raise insufficient_privilege; end if;
  if coalesce(p.bank_details->>'alias',p.bank_details->>'cbu',p.whatsapp) is null and not exists(select from public.mp_accounts where property_id=p.id) then
    raise exception 'Sin método de pago';
  end if;
  select value into chosen from jsonb_array_elements(public.booking_options(p_request))
    where value->>'ref'=p_ref;
  if chosen is null then raise exception 'La cotización cambió'; end if;
  if chosen->>'couponStatus'='applied' then
    update public.coupons set uses=uses+1 where property_id=p.id and code=chosen#>>'{coupon,code}'
      and (max_uses is null or uses<max_uses) returning id into strict coupon;
  end if;
  insert into public.guests(property_id,name,email,whatsapp)
    values(p.id,trim(p_contact->>'name'),lower(p_contact->>'email'),p_contact->>'phone') returning id into guest;
  insert into public.bookings(property_id,code,status,guest_id,check_in,check_out,adults,children,babies,pets,
      coupon_id,promotion_id,discount,total,deposit,balance,notes,origin)
    values(p.id,upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),'in_payment',guest,d1,d2,
      (p_request->>'adults')::integer,(p_request->>'children')::integer,
      (p_request->>'babies')::integer,(p_request->>'pets')::integer,coupon,
      (chosen#>>'{promotion,id}')::uuid,coalesce((chosen#>>'{promotion,discount}')::bigint,0)+
      coalesce((chosen#>>'{coupon,discount}')::bigint,0),(chosen->>'total')::bigint,
      (chosen->>'deposit')::bigint,(chosen->>'balance')::bigint,p_contact->>'notes','public')
    returning * into b;

  deadline:=clock_timestamp()+make_interval(mins=>p.hold_minutes);
  for line in select value from jsonb_array_elements(chosen->'units') loop
    qty:=(line->>'quantity')::integer;
    assigned:=0;
    for u in select unit.id from public.units unit
      where unit.property_id=p.id and unit.unit_type_id=(line->>'typeId')::uuid
        and unit.cleaning_status<>'out_of_service' and not exists (
          select from private.occupancy o where o.unit_id=unit.id
            and daterange(o.check_in,o.check_out) && daterange(d1,d2)
            and (o.expires_at is null or o.expires_at>clock_timestamp()))
      order by unit.sort_order,unit.id limit qty for update of unit
    loop
      assigned:=assigned+1;
      surcharge:=(line->>'surchargePerNight')::bigint;
      select array_agg((value->>'price')::bigint+surcharge/qty+
        case when assigned<=surcharge%qty then 1 else 0 end order by idx)
        into prices from jsonb_array_elements(line->'nightly') with ordinality x(value,idx);
      insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices) values(p.id,b.id,u,prices);
      insert into public.holds(property_id,booking_id,unit_id,check_in,check_out,expires_at)
        values(p.id,b.id,u,d1,d2,deadline);
    end loop;
    if assigned<>qty then raise exception 'Sin disponibilidad'; end if;
  end loop;

  for item in select value from jsonb_array_elements(p_request->'extras') loop
    qty:=(item->>'quantity')::integer;
    if item->>'slotId' is not null then
      update public.extra_slots set occupied=occupied+qty where id=(item->>'slotId')::uuid
        and property_id=p.id and occupied+qty<=capacity;
      if not found then raise exception 'Turno agotado'; end if;
    end if;
    insert into public.booking_extras(property_id,booking_id,extra_id,slot_id,quantity,price)
      select p.id,b.id,id,(item->>'slotId')::uuid,qty,price from public.extras
        where property_id=p.id and id=(item->>'id')::uuid;
  end loop;
  insert into private.checkouts(property_id,booking_id,expires_at,snapshot)
    values(p.id,b.id,deadline,chosen) returning token into secret;
  return jsonb_build_object('token',secret,'expiresAt',deadline,'code',b.code,
    'mercadoPago',b.deposit>0 and exists(select from public.mp_accounts where property_id=p.id),
    'alias',p.bank_details->>'alias','cbu',p.bank_details->>'cbu');
end;
$$;
