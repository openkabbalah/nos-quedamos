-- Una sola exclusión para las tres fuentes. El día de salida queda libre.
create table private.occupancy (
  source text not null,
  source_id uuid not null,
  property_id uuid not null,
  unit_id uuid not null,
  check_in date not null,
  check_out date not null,
  expires_at timestamptz,
  primary key (source, source_id),
  foreign key (property_id, unit_id) references public.units (property_id, id),
  constraint no_overlap exclude using gist
    (unit_id with =, daterange(check_in, check_out, '[)') with &&)
);
alter table private.occupancy enable row level security;
create index on private.occupancy (unit_id, expires_at) where expires_at is not null;

-- Las fechas y el estado se propagan después por la FK con ON UPDATE CASCADE.
create function private.copy_stay() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select b.check_in, b.check_out, b.status
    into strict new.check_in, new.check_out, new.status
    from public.bookings b
    where b.property_id = new.property_id and b.id = new.booking_id
    for key share;
  return new;
end;
$$;
create trigger copy_stay before insert or update of booking_id, property_id
on public.booking_units for each row execute function private.copy_stay();

create function private.sync_occupancy() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  deadline timestamptz;
begin
  if tg_op <> 'INSERT' then
    delete from private.occupancy where source = tg_table_name and source_id = old.id;
  end if;
  if tg_op = 'DELETE' then return null; end if;

  if tg_table_name = 'booking_units' then
    -- Durante el pago la exclusividad la da el hold con vencimiento.
    if new.status not in ('pending','confirmed','in_house') then return null; end if;
  elsif tg_table_name = 'holds' then
    deadline := new.expires_at;
    if deadline <= clock_timestamp() then return null; end if;
  end if;

  -- now() no es inmutable. Retirar vencidos al escribir evita depender de cron.
  delete from private.occupancy
    where unit_id = new.unit_id and expires_at <= clock_timestamp();
  insert into private.occupancy (source, source_id, property_id, unit_id, check_in, check_out, expires_at)
    values (tg_table_name, new.id, new.property_id, new.unit_id, new.check_in, new.check_out, deadline);
  return null;
end;
$$;

create trigger sync_occupancy after insert or update or delete on public.booking_units
  for each row execute function private.sync_occupancy();
create trigger sync_occupancy after insert or update or delete on public.holds
  for each row execute function private.sync_occupancy();
create trigger sync_occupancy after insert or update or delete on public.blocks
  for each row execute function private.sync_occupancy();

create function private.audit_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (property_id, actor_id, action, entity, entity_id, before_data, after_data)
    values (coalesce(new.property_id,old.property_id), auth.uid(), tg_op, tg_table_name,
            coalesce(new.id,old.id), to_jsonb(old), to_jsonb(new));
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['bookings','booking_units','booking_extras','payments','checkins','holds'] loop
    execute format('create trigger audit_booking after insert or update or delete on public.%I
      for each row execute function private.audit_booking()', t);
  end loop;
end;
$$;
