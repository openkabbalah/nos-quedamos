alter table public.properties
  add column gallery text[] not null default '{}',
  add column video_url text,
  add column logo_url text,
  add column brand_color text check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  add column privacy text,
  add column considerations text;

-- Lista explícita de campos públicos. Los datos bancarios se entregan recién con el hold.
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'id',p.id,'name',p.name,'location',p.location,'description',p.description,
    'arrival',to_char(p.check_in,'HH24:MI'),'departure',to_char(p.check_out,'HH24:MI'),
    'late',p.late_checkout,'breakfast',p.breakfast,'pets',p.pets_policy,
    'maxPets',p.max_pets,'policies',p.policies,'privacy',p.privacy,'notes',p.considerations,
    'percent',p.deposit_percent,'whatsapp',p.whatsapp,'gallery',p.gallery,
    'video',p.video_url,'color',p.brand_color,'logo',p.logo_url,
    'earliest',(statement_timestamp() at time zone 'America/Argentina/Cordoba')::date+p.min_advance_days,
    'promo',(select name from public.promotions where property_id=p.id and active order by created_at,id limit 1),
    'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'photos',t.photos,
       'description',t.description,'beds',t.beds)) from public.unit_types t where t.property_id=p.id),'[]'),
    'extras',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'name',e.name,
       'kind',e.kind,'price',e.price::text,'capacity',e.capacity,
       'slots',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'date',
          to_char(s.starts_at at time zone 'America/Argentina/Cordoba','YYYY-MM-DD HH24:MI'),
          'free',s.capacity-s.occupied) order by s.starts_at)
          from public.extra_slots s where s.property_id=p.id and s.extra_id=e.id
            and s.starts_at>statement_timestamp() and s.capacity>s.occupied),'[]')) order by e.name)
      from public.extras e where e.property_id=p.id),'[]')
  ) from public.properties p where p.slug=p_slug
$$;

-- La referencia identifica el desglose cotizado. Se vuelve a calcular al reservar.
create function public.booking_options(p_request jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(q || jsonb_build_object('ref',md5(q::text)) order by idx),'[]')
  from jsonb_array_elements(public.quote((p_request->>'propertyId')::uuid,
    (p_request->>'checkIn')::date,(p_request->>'checkOut')::date,
    (p_request->>'adults')::integer,(p_request->>'children')::integer,
    (p_request->>'babies')::integer,(p_request->>'pets')::integer,
    p_request->'extras',p_request->>'coupon')) with ordinality as x(q,idx)
$$;

-- Calendario de referencia: mejor tarifa inicial por unidad, considerando los
-- mínimos de estadía. Con llegada elegida se comprueba el rango exacto.
create function public.booking_calendar(p_property uuid,p_month date,p_start date default null)
returns jsonb language sql stable security definer set search_path='' as $$
  with days as (
    select p_month+i d from generate_series(0,30) i
    where p_month+i >= (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date
      + (select min_advance_days from public.properties where id=p_property)
      and (p_start is null or p_month+i>p_start)
  ), durations as (
    select 1 n union select min_nights from public.seasons where property_id=p_property
    union select min_nights from public.rates where property_id=p_property
  )
  select coalesce(jsonb_object_agg(d,price::text),'{}') from (
    select days.d,min((t.nightly->0->>'price')::bigint) price
    from days cross join durations
    cross join lateral private.quote_types(p_property,coalesce(p_start,d),
      case when p_start is null then d+n else d end) t
    where p_start is null or n=1 group by d
  ) x
$$;
revoke execute on function public.booking_page(text),public.booking_options(jsonb),
  public.booking_calendar(uuid,date,date) from public,anon,authenticated;
grant execute on function public.booking_page(text),public.booking_options(jsonb),
  public.booking_calendar(uuid,date,date) to service_role;
