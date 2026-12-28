-- Precios por tramo: "hasta N personas, este precio por noche". Es opcional por tipo de unidad.
alter table public.unit_types add column price_tiers jsonb;

-- Cuánto suma por noche una unidad con esa cantidad de personas, sobre el primer tramo.
create function private.tier_extra(tiers jsonb, guests integer)
returns bigint language sql immutable set search_path = '' as $$
  with t as (
    select (e->>'hasta')::integer as hasta, (e->>'precio')::bigint as precio
    from jsonb_array_elements(coalesce(tiers,'[]'::jsonb)) e
  )
  select coalesce(
    coalesce((select precio from t where hasta >= guests order by hasta limit 1),
             (select precio from t order by hasta desc limit 1))
    - (select precio from t order by hasta limit 1), 0)
$$;
grant execute on function private.tier_extra(jsonb,integer) to anon, authenticated, service_role;

create function private.check_price_tiers() returns trigger
language plpgsql set search_path = '' as $$
declare e jsonb; hasta integer; precio bigint; antes_hasta integer := 0; antes_precio bigint := 0;
begin
  if new.price_tiers is null or new.price_tiers in ('[]'::jsonb,'null'::jsonb) then
    new.price_tiers := null;
    return new;
  end if;
  if jsonb_typeof(new.price_tiers) <> 'array' or jsonb_array_length(new.price_tiers) > 20 then
    raise invalid_parameter_value;
  end if;
  for e in select v from jsonb_array_elements(new.price_tiers) v loop
    hasta := (e->>'hasta')::integer;
    precio := (e->>'precio')::bigint;
    if hasta is null or precio is null or hasta <= antes_hasta or hasta > new.capacity
      or precio <= 0 or precio < antes_precio then
      raise invalid_parameter_value;
    end if;
    antes_hasta := hasta; antes_precio := precio;
  end loop;
  -- El primer tramo es el precio base y reemplaza al cargo por persona adicional.
  new.base_price := (new.price_tiers->0->>'precio')::bigint;
  new.included_guests := null;
  new.extra_guest_price := 0;
  return new;
end $$;
create trigger check_price_tiers before insert or update on public.unit_types
  for each row execute function private.check_price_tiers();

do $$
declare
  cambios constant jsonb := jsonb_build_array(
    jsonb_build_array('public.save_setting_core(uuid,text,uuid,jsonb,boolean)',
      'included_guests extra_guest_price'';', 'included_guests extra_guest_price price_tiers'';'),
    jsonb_build_array('private.quote_bundles(uuid,date,date,integer)',
      'select b.ids, b.quantities, i.*, q.n,', 'select b.ids, b.quantities, b.places, i.*, q.n,'),
    jsonb_build_array('private.quote_bundles(uuid,date,date,integer)',
      '* extra_price as surcharge',
      '* extra_price + n * private.tier_extra((select u.price_tiers from public.unit_types u where u.id = l.type_id), least(capacity, ceil(people::numeric * capacity / places)::integer)) as surcharge'),
    jsonb_build_array('public.property_directory(jsonb)',
      '*t.extra_guest_price as importe', '*t.extra_guest_price+private.tier_extra(t.price_tiers,personas) as importe'),
    jsonb_build_array('public.property_directory(jsonb)',
      'greatest(0,personas-q.included)*q.extra_price*(salida-llegada) as bruto) v',
      'greatest(0,personas-q.included)*q.extra_price*(salida-llegada)+(select private.tier_extra(u.price_tiers,personas) from public.unit_types u where u.id=q.type_id)*(salida-llegada) as bruto) v'),
    jsonb_build_array('private.reschedule(public.bookings,uuid,uuid,date,date)',
      '*t.extra_guest_price', '*t.extra_guest_price+private.tier_extra(t.price_tiers,b.adults+b.children)')
  );
  c jsonb; def text;
begin
  for c in select v from jsonb_array_elements(cambios) v loop
    def := pg_get_functiondef((c->>0)::regprocedure);
    if position(c->>1 in def) = 0 then raise exception 'No encontré el texto a cambiar en %', c->>0; end if;
    execute replace(def, c->>1, c->>2);
  end loop;
end $$;
