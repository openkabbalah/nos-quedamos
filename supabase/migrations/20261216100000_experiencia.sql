alter table public.properties add column background_color text
  check (background_color ~ '^#[0-9a-fA-F]{6}$');

-- Se conserva la autorización de diseño y la lista de campos del resto del panel.
alter function public.save_setting(uuid,text,uuid,jsonb,boolean) rename to save_setting_before_background;
revoke execute on function public.save_setting_before_background(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.save_setting_before_background(p,section,item,fields,removing);
  if section='design' and fields ? 'background_color' then
    update public.properties set background_color=fields->>'background_color' where id=p;
  end if;
end $$;
revoke execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon;
grant execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;

alter function public.booking_page(text) rename to booking_page_before_background;
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.booking_page_before_background(p_slug) ||
    jsonb_build_object('background',p.background_color,
      'acceptsCard',private.is_pro(p.id) and exists(select from public.mp_accounts where property_id=p.id))
  from public.properties p where p.slug=p_slug
$$;
revoke execute on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

-- El enlace de escritura se consume en visit_link. El recibo queda solo en una cookie HttpOnly.
alter table private.visits add column receipt uuid unique not null default gen_random_uuid();
create function public.stay_summary(link uuid, completed boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'receipt',v.receipt,'name',p.name,'rules',p.policies,'color',p.brand_color,
    'background',p.background_color,'location',p.location,'lat',p.lat,'lng',p.lng,
    'whatsapp',p.whatsapp,'start',b.check_in,'end',b.check_out,
    'arrival',to_char(p.check_in,'HH24:MI'),'departure',to_char(p.check_out,'HH24:MI'),
    'unit',(select string_agg(u.name,', ' order by u.name) from public.booking_units bu
      join public.units u on u.id=bu.unit_id and u.property_id=bu.property_id
      where bu.booking_id=b.id and bu.property_id=p.id))
  from private.visits v
  join public.bookings b on b.id=v.booking_id and b.property_id=v.property_id
  join public.properties p on p.id=b.property_id
  where b.status='confirmed' and b.check_out>current_date
    and ((not completed and v.arrival=link) or
         (completed and v.receipt=link and v.arrival is null))
$$;
revoke execute on function public.stay_summary(uuid,boolean) from public,anon,authenticated;
grant execute on function public.stay_summary(uuid,boolean) to service_role;
