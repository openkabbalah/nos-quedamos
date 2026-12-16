alter table public.properties add column video_last boolean not null default false;

create or replace function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.booking_page_before_background(p_slug) ||
    jsonb_build_object('background',p.background_color,'videoLast',p.video_last,
      'acceptsCard',private.is_pro(p.id) and exists(select from public.mp_accounts where property_id=p.id))
  from public.properties p where p.slug=p_slug
$$;

create or replace function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
  if section='photos' then
    perform private.require_owner(p);
    if removing or item is distinct from p then raise insufficient_privilege; end if;
    -- Los campos omitidos se conservan. video_url explícitamente null quita el video.
    update public.properties a set
      gallery=case when fields ? 'gallery' then x.gallery else a.gallery end,
      video_url=case when fields ? 'video_url' then x.video_url else a.video_url end,
      video_last=case when fields ? 'video_last' then x.video_last else a.video_last end
    from jsonb_populate_record(null::public.properties,fields) x
    where a.id=p;
    return;
  end if;
  perform public.save_setting_before_background(p,section,item,fields,removing);
  if section='design' and fields ? 'background_color' then
    update public.properties set background_color=fields->>'background_color' where id=p;
  end if;
end $$;
