alter table public.properties
  add column lat numeric,
  add column lng numeric,
  add constraint coordinates_valid check (
    (lat is null and lng is null) or
    (lat is not null and lng is not null and lat between -90 and 90 and lng between -180 and 180)
  );

-- Un único objeto por alojamiento. El reemplazo de Storage requiere SELECT y UPDATE.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('property-videos','property-videos',true,52428800,array['video/mp4'])
on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

create policy property_video_owner on storage.objects for all to authenticated
using (bucket_id='property-videos' and exists (
  select from public.properties p where objects.name=p.id::text||'/video.mp4'
    and private.staff(p.id)='owner'
));

-- Compartido por la página de reserva y la vista previa.
alter function public.platform_page_data(text) rename to platform_page_without_coordinates;
create function public.platform_page_data(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
 select public.platform_page_without_coordinates(p_slug) ||
   jsonb_build_object('lat',a.lat,'lng',a.lng) from public.properties a where a.slug=p_slug
$$;
revoke execute on function public.platform_page_data(text) from public,anon,authenticated,service_role;

create or replace function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
  if section='location' then
    if private.staff(p) is distinct from 'owner' or removing or item is distinct from p then
      raise insufficient_privilege;
    end if;
    update public.properties set location=fields->>'location',
      lat=(fields->>'lat')::numeric,lng=(fields->>'lng')::numeric where id=p;
  elsif section='design' then
    if private.staff(p) is distinct from 'owner' or removing or item is distinct from p then
      raise insufficient_privilege;
    end if;
    update public.properties set brand_color=fields->>'brand_color',logo_url=fields->>'logo_url' where id=p;
  elsif section='integration' then
    perform private.require_owner(p);
    if removing or item is distinct from p then raise insufficient_privilege; end if;
    update public.properties set custom_domain=fields->>'custom_domain',
      show_groups=coalesce((fields->>'show_groups')::boolean,show_groups),
      show_waitlist=coalesce((fields->>'show_waitlist')::boolean,show_waitlist)
    where id=p;
  else
    perform public.save_setting_core(p,section,item,fields,removing);
  end if;
end;
$$;
