-- La ficha impresa usa el color de cada alojamiento.
create or replace function public.panel_detail(p uuid,booking uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.panel_detail_base(p,booking) || jsonb_build_object('variables',private.variables(b),
    'dni',g.dni,'passport',g.passport,'country',g.country,'province',g.province,'city',g.city,
    'address',g.address,'logo',a.logo_url,'color',a.brand_color)
  from public.bookings b
  join public.properties a on a.id=b.property_id
  left join public.guests g on g.id=b.guest_id
  where b.property_id=p and b.id=booking
$$;
