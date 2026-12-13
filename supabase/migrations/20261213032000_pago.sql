create table private.checkouts (
  token uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  booking_id uuid not null unique,
  expires_at timestamptz not null,
  snapshot jsonb not null,
  method text check(method in ('transfer','whatsapp')),
  accepted_at timestamptz,
  foreign key(property_id,booking_id) references public.bookings(property_id,id)
);
alter table private.checkouts enable row level security;
create index on public.holds(expires_at);
create index on public.holds(booking_id);
create index on private.checkouts(expires_at) where method is null;

create function public.expire_holds() returns void
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
  for b in
    select booking.* from public.bookings booking
    where booking.status='in_payment' and
      (exists(select from public.holds h where h.booking_id=booking.id and h.expires_at<=clock_timestamp())
      or exists(select from private.checkouts c where c.booking_id=booking.id
        and c.method is null and c.expires_at<=clock_timestamp()))
    order by booking.id for update skip locked
  loop
    delete from public.holds where booking_id=b.id;
    update public.bookings set status='expired' where id=b.id;
    if exists(select from private.checkouts where booking_id=b.id) then
      update public.extra_slots s set occupied=s.occupied-e.quantity
        from public.booking_extras e where e.booking_id=b.id and e.slot_id=s.id;
      update public.coupons set uses=uses-1 where id=b.coupon_id and uses>0;
    end if;
  end loop;
  delete from public.holds where expires_at<=clock_timestamp() and booking_id is null;
end;
$$;

create function public.begin_checkout(p_request jsonb,p_ref text,p_contact jsonb)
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
  if coalesce(p.bank_details->>'alias',p.bank_details->>'cbu',p.whatsapp) is null then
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
    'alias',p.bank_details->>'alias','cbu',p.bank_details->>'cbu');
end;
$$;

create function public.finish_checkout(p_token uuid,p_method text,p_receipt text default null)
returns text language plpgsql security definer set search_path='' as $$
declare
  c private.checkouts;
  b public.bookings;
begin
  select * into strict c from private.checkouts where token=p_token for update;
  select * into strict b from public.bookings where id=c.booking_id for update;
  if c.method=p_method and b.status='pending' then return b.code; end if;
  if b.status<>'in_payment' or c.expires_at<=clock_timestamp()
    or not exists(select from public.holds where booking_id=b.id)
    or exists(select from public.holds where booking_id=b.id and expires_at<=clock_timestamp())
    then raise exception 'El bloqueo venció'; end if;
  if p_method is null or p_method not in ('transfer','whatsapp') or not exists(
    select from public.properties p where p.id=b.property_id and case when p_method='transfer'
      then coalesce(p.bank_details->>'alias',p.bank_details->>'cbu') is not null
      else p.whatsapp is not null end
  ) then raise exception 'Método inválido'; end if;
  delete from public.holds where booking_id=b.id;
  update public.bookings set status='pending',origin=p_method where id=b.id;
  update private.checkouts set method=p_method,accepted_at=clock_timestamp() where token=p_token;
  if p_method='transfer' and b.deposit>0 then
    insert into public.payments(property_id,booking_id,amount,method,status,receipt)
      values(b.property_id,b.id,b.deposit,p_method,'pending',p_receipt);
  end if;
  return b.code;
end;
$$;
revoke execute on function public.expire_holds(),public.begin_checkout(jsonb,text,jsonb),
  public.finish_checkout(uuid,text,text) from public,anon,authenticated;
grant execute on function public.expire_holds(),public.begin_checkout(jsonb,text,jsonb),
  public.finish_checkout(uuid,text,text) to service_role;

-- Supabase incluye pg_cron y Storage. El PostgreSQL mínimo de pruebas no los incluye.
do $$
begin
  if exists(select from pg_available_extensions where name='pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('expire-booking-holds','* * * * *','select public.expire_holds()');
  end if;
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
      values('booking-receipts','booking-receipts',false,5242880,array['application/pdf','image/jpeg','image/png'])
      on conflict(id) do nothing;
  end if;
end;
$$;

-- Verificar que el hold siga vigente antes de aceptar bytes en Storage. El nombre
-- del objeto no incluye el token que autoriza la confirmación.
create function public.receipt_folder(p_token uuid) returns text
language sql stable security definer set search_path='' as $$
  select c.property_id::text || '/' || c.booking_id::text
  from private.checkouts c join public.bookings b on b.id=c.booking_id
  where c.token=p_token and c.method is null and c.expires_at>statement_timestamp()
    and b.status='in_payment' and b.deposit>0
    and exists(select from public.holds h where h.booking_id=b.id and h.expires_at>statement_timestamp())
$$;
revoke execute on function public.receipt_folder(uuid) from public,anon,authenticated;
grant execute on function public.receipt_folder(uuid) to service_role;
