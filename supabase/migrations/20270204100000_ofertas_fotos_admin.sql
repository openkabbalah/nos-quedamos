-- Fechas Libres: el admin carga las fotos que el alojamiento manda por WhatsApp.
create function public.offer_photos(target uuid, urls text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 if coalesce(cardinality(urls),0) not between 1 and 4 then raise invalid_parameter_value; end if;
 update public.offers set photo=urls[1], details=details||jsonb_build_object('photos',to_jsonb(urls[2:]))
   where id=target and active;
 if not found then raise invalid_parameter_value; end if;
end $$;
revoke all on function public.offer_photos(uuid,text[]) from public,anon;
grant execute on function public.offer_photos(uuid,text[]) to authenticated;
