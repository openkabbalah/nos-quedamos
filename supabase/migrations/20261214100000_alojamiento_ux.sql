-- Conservamos las dos opciones que hasta ahora estaban siempre publicadas.
alter table public.properties
  add column show_groups boolean not null default true,
  add column show_waitlist boolean not null default true;

update storage.buckets set allowed_mime_types=array_append(allowed_mime_types,'image/svg+xml')
where id='property-photos' and not ('image/svg+xml'=any(allowed_mime_types));

create policy logo_owner on storage.objects as restrictive for insert to authenticated
with check (bucket_id <> 'property-photos' or name !~ '^[^/]+/logo-' or exists (
  select from public.properties p where p.id::text=split_part(objects.name,'/',1)
  and private.staff(p.id)='owner'
));

alter function public.save_setting(uuid,text,uuid,jsonb,boolean) rename to save_setting_core;
revoke execute on function public.save_setting_core(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
  if section='design' then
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
revoke execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon;
grant execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;

create or replace function public.demo_page(token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.platform_page_data(p.slug)||jsonb_build_object('slug',p.slug,'whatsapp',p.whatsapp,'types',
 (select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'beds',t.beds,'photos',t.photos,'capacity',t.capacity,
 'description',t.description,'amenities',t.amenities,'price',t.base_price::text) order by t.name)
 from public.unit_types t where t.property_id=p.id))
 from public.properties p where p.status='demo' and p.demo_token=token
$$;
create or replace function public.booking_page(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.platform_page_data(p_slug)||jsonb_build_object(
 'groups',a.show_groups,'waitlist',a.show_waitlist,
 'gifts',private.is_pro(a.id) and exists(select from public.mp_accounts where property_id=a.id)) from public.properties a join public.organizations o on o.id=a.organization_id
 where a.status='active' and a.slug=p_slug and (o.expires_at is null or o.expires_at+interval '7 days'>now())
$$;
