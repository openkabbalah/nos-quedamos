-- app_metadata solo puede escribirlo el backend de Auth.
create function private.is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'superadmin', false)
$$;

create function private.staff(p uuid) returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.members where user_id = auth.uid() and property_id = p
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.staff(uuid) to authenticated;

-- Lista cerrada para no modificar tablas ajenas al proyecto.
do $$
declare t text;
begin
  foreach t in array array[
    'organizations','properties','members','unit_types','units','rate_plans','rates',
    'seasons','promotions','coupons','extras','extra_slots','guests','bookings',
    'booking_units','booking_extras','payments','holds','blocks','message_templates',
    'message_log','checkins','waitlist','vouchers','group_quotes','holidays','audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
    execute format('grant select on public.%I to authenticated', t);
    if t = 'audit_log' then
      execute 'create policy audit_read on public.audit_log for select to authenticated
        using ((select private.is_admin()) or private.staff(property_id) = ''owner'')';
      continue;
    end if;
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy platform on public.%I for all to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);

    if t not in ('organizations','properties') then
      execute format('create policy owners on public.%I for all to authenticated
        using (private.staff(property_id) = ''owner'')
        with check (private.staff(property_id) = ''owner'')', t);
    end if;
    if t in ('guests','checkins','waitlist','blocks','message_log') then
      execute format('create policy reception_write on public.%I for all to authenticated
        using (private.staff(property_id) = ''reception'')
        with check (private.staff(property_id) = ''reception'')', t);
    elsif t in ('units','unit_types','bookings','booking_units','booking_extras',
                'holds','message_templates','holidays','extras','extra_slots') then
      execute format('create policy reception_read on public.%I for select to authenticated
        using (private.staff(property_id) = ''reception'')', t);
    end if;
  end loop;
end;
$$;

create policy own_membership on public.members for select to authenticated
  using (user_id = (select auth.uid()));
create policy property_owner on public.properties for select to authenticated
  using (private.staff(id) = 'owner');
create policy property_settings on public.properties for update to authenticated
  using (private.staff(id) = 'owner') with check (private.staff(id) = 'owner');
create policy organization_owner on public.organizations for select to authenticated
  using (private.staff(property_id) = 'owner');

-- La recepción opera reservas sin poder reemplazar importes ni reasignarlas a otra sede.
create policy reception_update on public.bookings for update to authenticated
  using (private.staff(property_id) = 'reception')
  with check (private.staff(property_id) = 'reception');

create function private.protect_fields() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    if new.property_id <> old.property_id or new.id <> old.id then
      raise insufficient_privilege;
    end if;
    if tg_table_name = 'properties' then
      if old.organization_id <> new.organization_id then raise insufficient_privilege; end if;
    elsif tg_table_name = 'bookings' then
      if (new.total,new.deposit,new.discount,new.balance,new.coupon_id,new.promotion_id)
          is distinct from (old.total,old.deposit,old.discount,old.balance,old.coupon_id,old.promotion_id) then
        raise insufficient_privilege;
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger protect_fields before update on public.properties
  for each row execute function private.protect_fields();
create trigger protect_fields before update on public.bookings
  for each row execute function private.protect_fields();

-- Limpieza recibe solo datos operativos, sin fichas, tarifas ni datos personales.
create function public.cleaning_board(p uuid)
returns table(unit_id uuid, name text, status public.cleaning_status, notes text,
              arrival boolean, departure boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, u.name, u.cleaning_status, u.cleaning_notes,
    coalesce(bool_or(b.check_in = (now() at time zone 'America/Argentina/Cordoba')::date),false),
    coalesce(bool_or(b.check_out = (now() at time zone 'America/Argentina/Cordoba')::date),false)
  from public.units u left join public.booking_units b
    on b.unit_id = u.id and b.property_id = u.property_id
    and b.status in ('confirmed','in_house','completed')
  where u.property_id = p and (private.staff(p) is not null or private.is_admin())
  group by u.id order by u.sort_order, u.name
$$;

create function public.set_cleaning(p uuid, unit uuid, status public.cleaning_status, notes text)
returns void language sql security definer set search_path = '' as $$
  update public.units set cleaning_status = status, cleaning_notes = notes
  where property_id = p and id = unit
    and (private.staff(p) in ('owner','housekeeping') or private.is_admin())
$$;
revoke all on function public.cleaning_board(uuid),
  public.set_cleaning(uuid,uuid,public.cleaning_status,text) from public, anon;
grant execute on function public.cleaning_board(uuid),
  public.set_cleaning(uuid,uuid,public.cleaning_status,text) to authenticated;

-- La creación de reservas y sus importes congelados requiere el backend de cotización.
-- Las actualizaciones de fechas y estado se propagan por la FK, sin permisos de
-- escritura directa sobre los precios de las unidades o extras.
revoke insert on public.bookings from authenticated;
revoke insert, update, delete on public.booking_units, public.booking_extras from authenticated;
grant update (unit_id) on public.booking_units to authenticated;
