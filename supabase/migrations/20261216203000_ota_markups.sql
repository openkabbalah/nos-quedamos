alter table public.properties
  add column ota_booking_markup numeric(5,2) check (ota_booking_markup between 0 and 100),
  add column ota_airbnb_markup numeric(5,2) check (ota_airbnb_markup between 0 and 100);

alter function public.save_setting(uuid,text,uuid,jsonb,boolean) rename to save_setting_before_ota;
revoke execute on function public.save_setting_before_ota(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare
  booking numeric;
  airbnb numeric;
begin
  -- El comparador se guarda para la sede, independientemente de los rangos de tarifas.
  if section='rates' and fields ?| array['ota_booking_markup','ota_airbnb_markup'] then
    perform private.require_owner(p);
    if removing or item is distinct from p then raise insufficient_privilege; end if;
    booking:=nullif(trim(fields->>'ota_booking_markup'),'')::numeric;
    airbnb:=nullif(trim(fields->>'ota_airbnb_markup'),'')::numeric;
    if booking not between 0 and 100 or airbnb not between 0 and 100 then
      raise invalid_parameter_value;
    end if;
    update public.properties set
      ota_booking_markup=case when fields ? 'ota_booking_markup' then booking else ota_booking_markup end,
      ota_airbnb_markup=case when fields ? 'ota_airbnb_markup' then airbnb else ota_airbnb_markup end
    where id=p;
  else
    perform public.save_setting_before_ota(p,section,item,fields,removing);
  end if;
end $$;
revoke execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon;
grant execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;

alter function public.booking_page(text) rename to booking_page_before_ota;
revoke execute on function public.booking_page_before_ota(text) from service_role;
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.booking_page_before_ota(p_slug) || jsonb_build_object(
    'ota_booking_markup',p.ota_booking_markup,'ota_airbnb_markup',p.ota_airbnb_markup)
  from public.properties p where p.slug=p_slug
$$;
revoke execute on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

alter function public.property_directory(jsonb) rename to property_directory_before_ota;
revoke execute on function public.property_directory_before_ota(jsonb) from public,anon,authenticated,service_role;
create function public.property_directory(filters jsonb default '{}') returns jsonb
language sql stable security definer set search_path='' as $$
  with page as materialized (select public.property_directory_before_ota(filters) as result)
  select jsonb_set(result,'{items}',coalesce((
    select jsonb_agg(entry || jsonb_build_object(
      'ota_booking_markup',p.ota_booking_markup,'ota_airbnb_markup',p.ota_airbnb_markup) order by pos)
    from jsonb_array_elements(result->'items') with ordinality as rows(entry,pos)
    join public.properties p on p.slug=entry->>'slug'
  ),'[]'::jsonb)) from page
$$;
revoke execute on function public.property_directory(jsonb) from public;
grant execute on function public.property_directory(jsonb) to anon,authenticated,service_role;
