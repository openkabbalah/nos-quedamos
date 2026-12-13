alter table public.properties
  add column min_advance_days integer not null default 0 check (min_advance_days >= 0),
  add column max_pets integer not null default 0 check (max_pets >= 0),
  add column pet_fee bigint not null default 0 check (pet_fee >= 0),
  add column pet_per_night boolean not null default true,
  add column active_plan_id uuid,
  add foreign key (id, active_plan_id) references public.rate_plans(property_id, id);

alter table public.unit_types
  add column included_guests integer check (included_guests between 1 and capacity),
  add column extra_guest_price bigint not null default 0 check (extra_guest_price >= 0);

alter table public.coupons
  add column travel_from date,
  add column travel_until date,
  add check (travel_until >= travel_from),
  add column max_per_guest integer check (max_per_guest > 0),
  add column unit_type_ids uuid[] check (array_position(unit_type_ids, null) is null);

create index on public.bookings(property_id, coupon_id, guest_id) where coupon_id is not null;
create index on public.units(property_id, unit_type_id);
create index on public.seasons(property_id, unit_type_id, starts_on, ends_on);

-- La salida participa solo en la regla de cierre de salida. No se factura.
create function private.quote_types(p_property uuid, p_in date, p_out date)
returns table (
  type_id uuid, name text, capacity integer, stock integer, included integer,
  extra_price bigint, base_total bigint, nightly jsonb
) language sql stable set search_path = '' as $$
  with plan as (
    select r.id from public.rate_plans r
    join public.properties p on p.id = r.property_id
    where p.id = p_property and (p.active_plan_id is null or r.id = p.active_plan_id)
    order by r.created_at, r.id limit 1
  ), inventory as (
    select u.unit_type_id, count(*)::integer as stock
    from public.units u
    where u.property_id = p_property and u.cleaning_status <> 'out_of_service'
      and not exists (
        select from private.occupancy o
        where o.unit_id = u.id and o.property_id = p_property
          and daterange(o.check_in,o.check_out,'[)') && daterange(p_in,p_out,'[)')
          and (o.expires_at is null or o.expires_at > statement_timestamp())
      )
    group by u.unit_type_id
  ), calendar as (
    select t.id, d.day,
      coalesce(r.price, s.price,
        case when extract(isodow from d.day) in (5,6) then t.weekend_price end,
        t.base_price) as price,
      case when r.id is not null then 'day' when s.id is not null then 'season'
        when extract(isodow from d.day) in (5,6) and t.weekend_price is not null then 'weekend'
        else 'base' end as source,
      case when d.day = p_out then not coalesce(r.closed_departure,false)
        else not coalesce(r.closed,false)
          and greatest(r.min_nights,s.min_nights,1) <= p_out - p_in
          and (d.day <> p_in or (not coalesce(r.closed_arrival,false)
            and (s.arrival_days is null or extract(isodow from p_in) = any(s.arrival_days))))
        end as allowed
    from public.unit_types t
    join inventory i on i.unit_type_id = t.id
    cross join lateral (select p_in + generate_series(0,p_out-p_in) as day) d
    left join public.rates r on r.property_id = p_property and r.unit_type_id = t.id
      and r.rate_plan_id = (select id from plan) and r.day = d.day
    left join lateral (
      select * from public.seasons ss where ss.property_id = p_property
        and ss.unit_type_id = t.id and d.day between ss.starts_on and ss.ends_on
      order by ss.starts_on desc, ss.created_at desc, ss.id limit 1
    ) s on true
    where t.property_id = p_property
  )
  select t.id, t.name, t.capacity, i.stock, coalesce(t.included_guests,t.capacity),
    t.extra_guest_price, sum(c.price) filter (where c.day < p_out)::bigint,
    jsonb_agg(jsonb_build_object('date', c.day, 'price', c.price::text, 'source', c.source)
      order by c.day) filter (where c.day < p_out)
  from public.unit_types t join inventory i on t.id = i.unit_type_id
  join calendar c on t.id = c.id
  group by t.id, i.stock
  having bool_and(c.allowed is true and (c.day = p_out or c.price is not null))
$$;

-- Enumerar cantidades por tipo evita permutar unidades físicas equivalentes.
-- Se conserva cada combinación que no tenga una unidad prescindible.
create function private.quote_bundles(p_property uuid, p_in date, p_out date, people integer)
returns table (types uuid[], units jsonb, lodging bigint)
language sql stable set search_path = '' as $$
  with recursive inventory as materialized (
    select t.*, coalesce(sum(t.stock::bigint*t.capacity) over (
      order by t.type_id rows between 1 following and unbounded following),0) as remaining
    from private.quote_types(p_property,p_in,p_out) t
  ), bundles(ids, quantities, places, smallest, included_total) as (
    select array[]::uuid[], array[]::integer[], 0, null::integer, 0
    union all
    select b.ids || i.type_id, b.quantities || q.n, b.places + q.n*i.capacity,
      least(b.smallest,i.capacity), b.included_total + q.n*i.included
    from bundles b join inventory i on b.places < people
      and (b.smallest is null or i.type_id > b.ids[cardinality(b.ids)])
    cross join lateral generate_series(1, least(i.stock,1+(people-b.places-1)/i.capacity)) q(n)
    -- Cortar ramas que no alcanzan el cupo ni sumando todo el stock restante.
    where b.places + q.n*i.capacity + i.remaining >= people
      and b.places + q.n*i.capacity - least(b.smallest,i.capacity) < people
  ), lines as (
    select b.ids, b.quantities, i.*, q.n,
      greatest(0, people - b.included_total) as extra_people,
      q.n*(i.capacity-i.included) as extra_places
    from bundles b
    cross join lateral unnest(b.ids,b.quantities) as q(id,n)
    join inventory i on i.type_id = q.id
    where b.places >= people and b.places - b.smallest < people
  ), allocated as (
    -- Primero se usan todas las plazas incluidas y después los recargos más baratos.
    select l.*, least(extra_places, greatest(0, extra_people - coalesce(
      sum(extra_places) over (partition by ids, quantities order by extra_price, type_id
        rows between unbounded preceding and 1 preceding),0))) * extra_price as surcharge
    from lines l
  )
  select ids, jsonb_agg(jsonb_build_object(
    'typeId',type_id, 'name',name, 'quantity',n, 'available',stock, 'capacity',capacity,
    'nightly',nightly, 'surchargePerNight',surcharge::text
  ) order by type_id), sum(base_total*n + surcharge*(p_out-p_in))::bigint
  from allocated group by ids,quantities
$$;

-- El trigger protect_fields resuelve este predicado también al editar tarifas
-- del alojamiento con el rol de servidor.
grant usage on schema private to service_role;
grant execute on function private.is_admin() to service_role;
