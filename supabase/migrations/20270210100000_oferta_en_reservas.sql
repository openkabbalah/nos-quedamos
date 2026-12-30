-- Las ofertas publicadas desde el panel valen también en la página de reservas y al cotizar.
create function private.con_oferta(p uuid, tipo uuid, dia date, normal bigint) returns bigint
language sql stable set search_path='' as $$
 select case when normal is null then null else least(normal,(
   select min(d.price) from public.offers o join public.offer_dates d on d.offer_id=o.id
   where o.property_id=p and o.unit_type_id=tipo and o.active and d.approved and d.removed_at is null
     and dia>=d.starts and dia<d.ends)) end
$$;

-- El precio con oferta no se suma a las promociones automáticas. Los cupones siguen valiendo.
create function private.hay_oferta(p uuid, tipos uuid[], desde date, hasta date) returns boolean
language sql stable set search_path='' as $$
 select exists(select from public.offers o join public.offer_dates d on d.offer_id=o.id
   where o.property_id=p and o.unit_type_id=any(tipos) and o.active and d.approved and d.removed_at is null
     and daterange(d.starts,d.ends,'[)') && daterange(desde,hasta,'[)'))
$$;
revoke all on function private.con_oferta(uuid,uuid,date,bigint),private.hay_oferta(uuid,uuid[],date,date)
  from public,anon,authenticated;

-- Cada función se reescribe de una vez: con un solo cambio quedaría mal formada.
create function pg_temp.cambiar(funcion text, cambios text[]) returns void language plpgsql as $$
declare def text:=pg_get_functiondef(funcion::regprocedure); i int;
begin
 for i in 1..array_length(cambios,1) loop
   if position(cambios[i][1] in def)=0 then raise exception 'No se encontró % en %',cambios[i][1],funcion; end if;
   def:=replace(def,cambios[i][1],cambios[i][2]);
 end loop;
 execute def;
end $$;
select pg_temp.cambiar('private.quote_types(uuid,date,date)',array[
  ['coalesce(r.price, s.price,','private.con_oferta(p_property,t.id,d.day,coalesce(r.price, s.price,'],
  ['t.base_price) as price,','t.base_price)) as price,']]);
select pg_temp.cambiar('public.booking_calendar(uuid,date,date)',array[
  ['coalesce(r.price,s.price,','private.con_oferta(p_property,t.id,d,coalesce(r.price,s.price,'],
  ['t.base_price) order by d),','t.base_price)) order by d),']]);
select pg_temp.cambiar('private.descuentos_reserva(uuid,date,date,bigint,uuid[],text,uuid,uuid)',array[
  ['pr.active and private.promo_fecha(',
   'pr.active and not private.hay_oferta(p_property,types,p_check_in,p_check_out) and private.promo_fecha(']]);

alter function public.booking_page(text) rename to booking_page_before_dates;
revoke all on function public.booking_page_before_dates(text) from public,anon,authenticated;
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
 select b.page||jsonb_build_object('offers',coalesce((
   select jsonb_agg(jsonb_build_object('name','Oferta '||t.name,'kind','dates',
     'conditions',jsonb_build_object('from',d.starts,'to',d.ends),
     'percent',null,'amount',d.price::text) order by d.starts)
   from public.properties p join public.offers o on o.property_id=p.id and o.active
   join public.unit_types t on t.id=o.unit_type_id
   join public.offer_dates d on d.offer_id=o.id and d.approved and d.removed_at is null
   where p.slug=p_slug and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date
     and private.offer_free(o.unit_type_id,d.starts,d.ends)),'[]')||coalesce(b.page->'offers','[]'))
 from (select public.booking_page_before_dates(p_slug) as page) b where b.page is not null
$$;
revoke all on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

alter function public.booking_dates(uuid,date,date) rename to booking_dates_before_offers;
revoke all on function public.booking_dates_before_offers(uuid,date,date) from public,anon,authenticated;
create function public.booking_dates(p_property uuid,p_month date,p_start date) returns jsonb
language sql stable security definer set search_path='' as $$
 with base as materialized (select public.booking_dates_before_offers(p_property,p_month,p_start) as r)
 select r||jsonb_build_object('offers',coalesce(r->'offers','{}')||coalesce((
   select jsonb_object_agg(day.key,true) from jsonb_object_keys(r->'prices') day(key)
   where exists(select from public.offers o join public.offer_dates d on d.offer_id=o.id
     where o.property_id=p_property and o.active and d.approved and d.removed_at is null
       and case when p_start is null then day.key::date>=d.starts and day.key::date<d.ends
         else daterange(d.starts,d.ends,'[)') && daterange(p_start,day.key::date,'[)') end)),'{}'))
 from base
$$;
revoke all on function public.booking_dates(uuid,date,date) from public,anon,authenticated;
grant execute on function public.booking_dates(uuid,date,date) to service_role;
