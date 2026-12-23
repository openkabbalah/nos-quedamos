-- Las dos columnas heredan la RLS de properties. NULL desactiva la comparación.
alter table public.properties
 add column platform_markup numeric(5,2),
 add column platform_confirmed boolean not null default false,
 add constraint tarifa_plataforma_confirmada check (
   (platform_markup is null and not platform_confirmed) or
   (platform_markup is not null and platform_markup>0 and platform_markup<=100 and platform_confirmed)
 );

alter function public.save_setting(uuid,text,uuid,jsonb,boolean) rename to save_setting_before_markup;
revoke all on function public.save_setting_before_markup(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
 if section='properties' and fields ?| array['platform_markup','platform_confirmed'] then
   if private.staff(p) is distinct from 'owner' or removing or item is distinct from p then
     raise insufficient_privilege;
   end if;
   if fields->>'platform_markup' is not null and (
     fields->'platform_confirmed' is distinct from 'true'::jsonb or
     fields->>'platform_markup' !~ '^[0-9]{1,3}([.][0-9]{1,2})?$') then
     raise invalid_parameter_value;
   end if;
   update public.properties set platform_markup=(fields->>'platform_markup')::numeric,
     platform_confirmed=fields->>'platform_markup' is not null where id=p;
   fields:=fields-'platform_markup'-'platform_confirmed';
   if fields='{}'::jsonb then return; end if;
 end if;
 perform public.save_setting_before_markup(p,section,item,fields,removing);
end $$;
revoke execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon;
grant execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;

-- Mantener intacta la referencia que verifica begin_checkout. Sólo enriquecer la respuesta.
alter function public.booking_options(jsonb) rename to booking_options_before_savings;
revoke all on function public.booking_options_before_savings(jsonb) from public,anon,authenticated;
create function public.booking_options(p_request jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(q || jsonb_build_object(
   'savings',case when ahorro>0 then jsonb_build_object('before',(total+ahorro)::text,
   'amount',ahorro::text,'percent',round(100.0*ahorro/(total+ahorro),2)) end,
   'comparison',case when diferencia>0 then jsonb_build_object(
    'total',(total+diferencia)::text,'amount',diferencia::text) end) order by idx),'[]')
 from jsonb_array_elements(public.booking_options_before_savings(p_request)) with ordinality x(q,idx)
 join public.properties p on p.id=(p_request->>'propertyId')::uuid
 cross join lateral (select (q->>'total')::bigint total,
   coalesce((q#>>'{promotion,discount}')::bigint,0)+coalesce((q#>>'{coupon,discount}')::bigint,0) ahorro) a
 cross join lateral (select round(((q->>'lodging')::bigint-ahorro)*p.platform_markup/100)::bigint diferencia) b
$$;
revoke all on function public.booking_options(jsonb) from public,anon,authenticated;
grant execute on function public.booking_options(jsonb) to service_role;

alter function public.booking_page(text) rename to booking_page_before_offers;
revoke all on function public.booking_page_before_offers(text) from public,anon,authenticated;
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
 select public.booking_page_before_offers(p_slug)||jsonb_build_object('offers',coalesce((
   select jsonb_agg(jsonb_build_object('name',r.name,'kind',r.kind,'conditions',r.conditions,
     'percent',r.percent,'amount',r.amount::text) order by r.created_at,r.id)
   from public.promotions r where r.property_id=p.id and r.active),'[]'))
 from public.properties p where p.slug=p_slug
$$;
revoke all on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

-- Compartir el predicado de fechas con el cotizador sin duplicar la lógica de descuentos.
create function private.promo_fecha(pr public.promotions,p_check_in date,p_check_out date,hoy date)
returns boolean language sql immutable set search_path='' as $$
 select case pr.kind
      when 'long_stay' then p_check_out-p_check_in >= (pr.conditions->>'min_nights')::int
      when 'early' then p_check_in-hoy >= (pr.conditions->>'min_days')::int
      when 'last_minute' then p_check_in-hoy <= (pr.conditions->>'max_days')::int
      when 'weekdays' then (pr.conditions->'days') @> (
        select jsonb_agg(distinct extract(isodow from p_check_in+i))
        from generate_series(0,least(p_check_out-p_check_in-1,6)) as i)
    end
$$;
revoke all on function private.promo_fecha(public.promotions,date,date,date) from public,anon,authenticated;

create or replace function private.descuentos_reserva(p_property uuid, p_check_in date, p_check_out date,
  lodging bigint, types uuid[], p_coupon text, p_guest_id uuid, actual uuid default null)
returns table(promotion_id uuid,promotion_name text,code text,promo_discount bigint,coupon_discount bigint)
language sql stable set search_path='' as $$
  with fechas as (
    select (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date as hoy
  ), promo as (
    select pr.id,pr.name,private.discount(lodging,pr.amount,pr.percent) as ahorro
    from public.promotions pr cross join fechas
    where pr.property_id=p_property and pr.active and private.promo_fecha(pr,p_check_in,p_check_out,hoy)
    order by ahorro desc,pr.id limit 1
  ), cupon as (
    select c.* from public.coupons c cross join fechas
    where c.property_id=p_property and c.code=nullif(btrim(p_coupon),'')
      and (c.valid_from is null or c.valid_from<=hoy)
      and (c.valid_until is null or hoy<=c.valid_until)
      and (c.travel_from is null or c.travel_from<=p_check_in)
      and (c.travel_until is null or p_check_out-1<=c.travel_until)
      and lodging>=coalesce(c.minimum_amount,0)
      and (c.unit_type_ids is null or types <@ c.unit_type_ids)
      -- Al mover ya se consumió un uso. No volver a contarlo ni incrementarlo.
      and (c.max_uses is null or c.uses < c.max_uses or actual is not null)
      and (c.max_per_guest is null or p_guest_id is null or exists (
        select from public.guests buyer where buyer.property_id=p_property and buyer.id=p_guest_id
          and c.max_per_guest > (select count(*) from public.bookings b
            join public.guests g on g.id=b.guest_id
            where b.property_id=p_property and b.coupon_id=c.id and b.id is distinct from actual
              and (g.id=p_guest_id or (actual is not null and lower(g.email)=lower(buyer.email)))
              and b.status not in ('cancelled','expired'))))
  ), opciones as (
    select pr.id,pr.name,c.code,c.stackable,coalesce(pr.ahorro,0) as mejor,
      private.discount(lodging-case when c.stackable then coalesce(pr.ahorro,0) else 0 end,
                       c.amount,c.percent) as ahorro_cupon
    from fechas left join promo pr on true left join cupon c on true
  )
  select o.id,o.name,o.code,
    case when not o.stackable and o.ahorro_cupon>o.mejor then 0 else o.mejor end,
    case when o.stackable or o.ahorro_cupon>o.mejor then o.ahorro_cupon else 0 end
  from opciones o
$$;

-- En llegada se indica una posible promo. La salida valida el intervalo completo.
create function public.booking_dates(p_property uuid,p_month date,p_start date) returns jsonb
language sql stable security definer set search_path='' as $$
 with dias as materialized (select public.booking_calendar(p_property,p_month,p_start) as precios)
 select jsonb_build_object('prices',precios,'offers',coalesce((
 select jsonb_object_agg(day.key,true)
 from jsonb_object_keys(precios) day(key)
 where exists(select from public.promotions pr
   where pr.property_id=p_property and pr.active and private.promo_fecha(pr,
    coalesce(p_start,day.key::date),
    case when p_start is not null then day.key::date
      when pr.kind='long_stay' then day.key::date+(pr.conditions->>'min_nights')::int
      else day.key::date+1 end,
    (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date))
 ),'{}')) from dias
$$;
revoke all on function public.booking_dates(uuid,date,date) from public,anon,authenticated;
grant execute on function public.booking_dates(uuid,date,date) to service_role;
