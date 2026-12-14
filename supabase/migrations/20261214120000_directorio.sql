alter table public.properties
  add column listed boolean not null default true,
  add column locality text,
  add column province text;

-- Se mantienen las políticas de dueño existentes. El visitante no lee las tablas.
alter table public.properties enable row level security;
revoke select on public.properties,public.organizations,public.unit_types from anon,public;

-- Preservar el formulario y la lista de campos permitidos de save_setting_core.
create or replace function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
  if section='properties' and fields ? 'listed' then
    if private.staff(p) is distinct from 'owner' or removing or item is distinct from p then
      raise insufficient_privilege;
    end if;
    update public.properties set listed=(fields->>'listed')::boolean where id=p;
    if fields - 'listed' <> '{}'::jsonb then
      perform public.save_setting_core(p,section,item,fields - 'listed',false);
    end if;
  elsif section='location' then
    if private.staff(p) is distinct from 'owner' or removing or item is distinct from p then
      raise insufficient_privilege;
    end if;
    update public.properties set location=fields->>'location',
      locality=case when fields ? 'locality' then fields->>'locality' else locality end,
      province=case when fields ? 'province' then fields->>'province' else province end,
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

create function private.directory_text(v text) returns text
language sql immutable set search_path='' as $$
  select translate(lower(trim(coalesce(v,''))),'áéíóúü','aeiouu')
$$;
revoke execute on function private.directory_text(text) from public,anon,authenticated;

-- Solo se exponen estos campos, incluso para una llamada directa sin filtros.
-- Las ubicaciones históricas tienen formato "Localidad, Provincia". No se
-- reenvían direcciones, números de calle, enlaces ni coordenadas.
create function public.property_directory(filters jsonb default '{}') returns jsonb
language sql stable security definer set search_path='' as $$
  with eligible as (
    select p.id,p.name,p.slug,p.max_pets,p.gallery[1] as photo,
      coalesce(p.locality,case when p.location ~ '^[[:alpha:] .''-]+(, *[[:alpha:] .''-]+)?$'
        then trim(split_part(p.location,',',1)) end) as locality,
      coalesce(p.province,case when p.location ~ ', *[[:alpha:] .''-]+$'
        then trim(regexp_replace(p.location,'^.*,','')) end) as province
    from public.properties p join public.organizations o on o.id=p.organization_id
    where p.listed and p.status='active' and o.subscription_status in ('active','trial')
      and (o.expires_at is null or o.expires_at>now())
      and (filters->>'mascotas' is distinct from '1' or p.max_pets>0)
      and strpos(private.directory_text(p.name),private.directory_text(filters->>'nombre'))>0
  ), matches as (
    select e.name,e.slug,e.locality,e.province,e.max_pets,
      coalesce(e.photo,details.photo) as photo,details.price,details.capacity,details.amenities
    from eligible e
    cross join lateral (
      select min(t.base_price)::text as price,max(t.capacity) as capacity,
        (array_agg(t.photos[1] order by t.name) filter(where t.photos[1] is not null))[1] as photo,
        coalesce(array_agg(distinct trim(service) order by trim(service))
          filter(where trim(service)<>''),'{}') as amenities
      from public.unit_types t left join lateral unnest(t.amenities) service on true
      where t.property_id=e.id
        and (filters->>'personas' is null or t.capacity>=(filters->>'personas')::int)
        and not exists (
          select from jsonb_array_elements_text(filters->'servicios') f
          where not exists (
            select from unnest(t.amenities) a
            where private.directory_text(a) ~ case f
              when 'pileta' then '\m(pileta|piscina)\M'
              when 'wifi' then 'wi[- ]?fi'
              when 'aire' then 'aire acondicionado'
              when 'parrilla' then '\m(parrilla|asador)\M'
              when 'cochera' then '\m(cochera|estacionamiento)\M'
            end
          )
        )
    ) details
    where strpos(private.directory_text(concat_ws(' ',e.locality,e.province)),private.directory_text(filters->>'zona'))>0
      and (details.capacity is not null or (filters->>'personas' is null and coalesce(jsonb_array_length(filters->'servicios'),0)=0))
      and (filters->>'precio' is null or details.price::numeric<=(filters->>'precio')::numeric*100)
  )
  select jsonb_build_object('total',(select count(*) from matches),
    'items',coalesce((select jsonb_agg(to_jsonb(page) order by page.name,page.slug)
      from (select * from matches order by name,slug limit 12
        offset greatest(0,coalesce((filters->>'pagina')::int,1)-1)::bigint*12) page),'[]'))
$$;
revoke execute on function public.property_directory(jsonb) from public;
grant execute on function public.property_directory(jsonb) to anon,authenticated,service_role;
