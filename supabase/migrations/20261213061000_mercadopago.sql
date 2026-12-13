create table public.mp_accounts (
  property_id uuid primary key references public.properties(id),
  collector text not null,
  ciphertext text not null,
  expires_at timestamptz not null
);
alter table public.mp_accounts enable row level security;
revoke all on public.mp_accounts from public,anon,authenticated;
grant select,insert,update on public.mp_accounts to service_role;
-- El dueño solo puede consultar si su sede está vinculada.
grant select(property_id) on public.mp_accounts to authenticated;
create policy own_connection on public.mp_accounts for select to authenticated
  using (private.staff(property_id)='owner' or private.is_admin());

-- Una operación del proveedor no se puede crear, modificar o borrar desde el panel.
create policy mp_insert on public.payments as restrictive for insert to authenticated
  with check (mp_payment_id is null);
create policy mp_update on public.payments as restrictive for update to authenticated
  using (mp_payment_id is null) with check (mp_payment_id is null);
create policy mp_delete on public.payments as restrictive for delete to authenticated
  using (mp_payment_id is null);

alter table private.checkouts add column mp_reference uuid unique, add column mp_collector text;

-- Solo entregar el indicador de disponibilidad al navegador, nunca el identificador del vendedor.
create or replace function public.begin_checkout(p_request jsonb,p_ref text,p_contact jsonb)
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

create function public.mp_checkout(p_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c private.checkouts;
begin
  select * into strict c from private.checkouts where token=p_token for update;
  if public.receipt_folder(p_token) is null then raise exception 'Hold inválido'; end if;
  update private.checkouts set mp_reference=coalesce(mp_reference,gen_random_uuid()),
    mp_collector=a.collector,accepted_at=clock_timestamp()
    from public.mp_accounts a where token=p_token and a.property_id=c.property_id
    returning private.checkouts.* into strict c;
  return (select jsonb_build_object('property',c.property_id,'reference',c.mp_reference,
    'deposit',b.deposit::text,'code',b.code,'expires',c.expires_at,'slug',p.slug)
    from public.bookings b join public.properties p on p.id=b.property_id where b.id=c.booking_id);
end $$;

-- El cobro y la notificación se confirman en la misma transacción. El índice único de
-- payments evita repetir efectos aun con entregas simultáneas del mismo pago.
create function public.mp_credit(p_property uuid,p_collector text,p_reference uuid,p_payment text,p_amount bigint)
returns text language plpgsql security definer set search_path='' as $$
declare
  c private.checkouts;
  b public.bookings;
  line record;
  target uuid;
begin
  perform 1 from public.properties where id=p_property for update;
  select * into strict c from private.checkouts where property_id=p_property
    and mp_reference=p_reference and mp_collector=p_collector for update;
  select * into strict b from public.bookings where id=c.booking_id for update;
  insert into public.payments(property_id,booking_id,method,status,amount,mp_payment_id)
    values(p_property,b.id,'mercadopago','refund_pending',p_amount,p_payment)
    on conflict(mp_payment_id) do nothing;
  if not found then return 'duplicate'; end if;

  if c.method is null and b.status in ('in_payment','expired') and b.deposit=p_amount
    and b.check_in >= (now() at time zone 'America/Argentina/Cordoba')::date then
    begin
      delete from public.holds where booking_id=b.id;
      if b.status='expired' then
        if b.coupon_id is not null then
          update public.coupons set uses=uses+1 where id=b.coupon_id and (max_uses is null or uses<max_uses);
          if not found then raise no_data_found; end if;
        end if;
        for line in select * from public.booking_extras where booking_id=b.id and slot_id is not null loop
          update public.extra_slots set occupied=occupied+line.quantity
            where id=line.slot_id and occupied+line.quantity<=capacity;
          if not found then raise no_data_found; end if;
        end loop;
      end if;
      -- Reemplazar solo unidades indisponibles y conservar tipo y precios congelados.
      if not exists(select from public.booking_units where booking_id=b.id) then raise no_data_found; end if;
      for line in select bu.id,bu.unit_id,u.unit_type_id from public.booking_units bu
        join public.units u on u.id=bu.unit_id where bu.booking_id=b.id order by bu.id
      loop
        select u.id into strict target from public.units u where u.property_id=p_property
          and u.unit_type_id=line.unit_type_id and u.cleaning_status<>'out_of_service'
          and not exists(select from private.occupancy o where o.unit_id=u.id
            and daterange(o.check_in,o.check_out) && daterange(b.check_in,b.check_out)
            and (o.expires_at is null or o.expires_at>clock_timestamp()))
          and not exists(select from public.booking_units x where x.booking_id=b.id and x.id<>line.id and x.unit_id=u.id)
          order by (u.id=line.unit_id) desc,u.sort_order,u.id limit 1 for update;
        if target<>line.unit_id then update public.booking_units set unit_id=target where id=line.id; end if;
      end loop;
      update public.bookings set status='confirmed',origin='mercadopago',balance=total-p_amount where id=b.id;
      update public.payments set status='approved' where mp_payment_id=p_payment;
      return 'confirmed';
    exception when exclusion_violation or no_data_found then
      -- PostgreSQL revierte toda la reasignación, incluidos cupón y turnos.
      null;
    end;
  end if;
  perform private.enqueue(b,'Devolución pendiente','owner',p_payment);
  return 'refund_pending';
end $$;
revoke execute on function public.mp_checkout(uuid),public.mp_credit(uuid,text,uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.mp_checkout(uuid),public.mp_credit(uuid,text,uuid,text,bigint) to service_role;
