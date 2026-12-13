create or replace function public.quote(
  p_property uuid, p_check_in date, p_check_out date, p_adults integer,
  p_children integer default 0, p_babies integer default 0, p_pets integer default 0,
  p_extras jsonb default '[]', p_coupon text default null, p_guest_id uuid default null
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  prop public.properties;
  today date := (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date;
  nights integer := p_check_out-p_check_in;
  people integer := p_adults+p_children;
  advance integer := p_check_in-today;
  pet_total bigint;
  extras_total bigint;
  result jsonb;
begin
  if nights is null or nights <= 0 or not isfinite(p_check_in) or not isfinite(p_check_out)
    or p_babies is null or people is null or p_adults < 1 or p_children < 0 or p_babies < 0
    or p_pets is null or p_pets < 0 then
    raise exception 'Fechas o huéspedes inválidos' using errcode='22023';
  end if;
  select * into prop from public.properties where id=p_property;
  if not found or advance < prop.min_advance_days or p_pets > prop.max_pets then
    return '[]';
  end if;
  pet_total := prop.pet_fee*p_pets*case when prop.pet_per_night then nights else 1 end;
  extras_total := private.quote_extras(p_property,p_check_in,p_check_out,people,p_extras);

  with promotions as (
    select * from public.promotions pr
    where pr.property_id=p_property and pr.active and case pr.kind
      when 'long_stay' then nights >= (pr.conditions->>'min_nights')::integer
      when 'early' then advance >= (pr.conditions->>'min_days')::integer
      when 'last_minute' then advance <= (pr.conditions->>'max_days')::integer
      when 'weekdays' then (pr.conditions->'days') @> (
        select jsonb_agg(distinct extract(isodow from p_check_in+i))
        from generate_series(0,least(nights-1,6)) as i)
    end
  ), valid_coupon as (
    select c.* from public.coupons c
    where c.property_id=p_property and c.code=nullif(btrim(p_coupon),'')
      and (c.valid_from is null or c.valid_from<=today)
      and (c.valid_until is null or today<=c.valid_until)
      and (c.travel_from is null or c.travel_from<=p_check_in)
      and (c.travel_until is null or p_check_out-1<=c.travel_until)
      and (c.max_uses is null or c.uses<c.max_uses)
      and (c.max_per_guest is null or (
        exists (select from public.guests g where g.property_id=p_property and g.id=p_guest_id)
        and c.max_per_guest > (select count(*) from public.bookings b
          where b.property_id=p_property and b.coupon_id=c.id and b.guest_id=p_guest_id
            and b.status not in ('cancelled','expired'))))
  ), choices as (
    select b.*, promo.id as promotion_id, promo.name as promotion_name,
      coalesce(promo.saving,0) as best, c.code, c.stackable,
      private.discount(b.lodging - case when c.stackable then coalesce(promo.saving,0) else 0 end,
        c.amount,c.percent) as coupon_value
    from private.quote_bundles(p_property,p_check_in,p_check_out,people) b
    left join lateral (
      select pr.id, pr.name, private.discount(b.lodging,pr.amount,pr.percent) as saving
      from promotions pr order by saving desc, pr.id limit 1
    ) promo on true
    left join valid_coupon c on b.lodging >= coalesce(c.minimum_amount,0)
      and (c.unit_type_ids is null or b.types <@ c.unit_type_ids)
  ), discounts as (
    select *,
      case when not stackable and coupon_value > best then 0 else best end as promo_discount,
      case when stackable or coupon_value > best then coupon_value else 0 end as coupon_discount
    from choices
  ), totals as (
    select *, lodging - promo_discount - coupon_discount + pet_total + extras_total as total
    from discounts
  ), amounts as (
    select *, least(lodging - promo_discount - coupon_discount,round((lodging - promo_discount - coupon_discount)*prop.deposit_percent/1000000)*10000)::bigint as deposit
    from totals
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'units',units, 'lodging',lodging::text, 'petFee',pet_total::text, 'extrasTotal',extras_total::text,
    'promotion',case when promo_discount>0 then jsonb_build_object(
      'id',promotion_id,'name',promotion_name,'discount',promo_discount::text) end,
    'coupon',case when coupon_discount>0 then jsonb_build_object(
      'code',code,'discount',coupon_discount::text) end,
    'couponStatus',case when nullif(btrim(p_coupon),'') is null then 'none'
      when code is null then 'ineligible' when coupon_discount>0 then 'applied' else 'not_better' end,
    'total',total::text,'deposit',deposit::text,'balance',(total-deposit)::text
  ) order by total,units),'[]') into result from amounts;
  return result;
end;
$$;
