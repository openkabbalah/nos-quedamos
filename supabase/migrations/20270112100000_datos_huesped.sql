-- Datos de facturación del huésped: domicilio y documento. El pedido al reservar es opcional.
alter table public.properties add column ask_guest_data boolean not null default false;
alter table public.guests
  add column passport text check (length(passport) <= 20),
  add column country text check (length(country) <= 60),
  add column province text check (length(province) <= 80),
  add column city text check (length(city) <= 100),
  add column address text check (length(address) <= 160);

-- "required" exige todos los campos (reserva pública). El panel puede guardar datos parciales.
create function private.guest_data(d jsonb, required boolean) returns jsonb
language plpgsql immutable set search_path='' as $$
declare
  country text := nullif(btrim(d->>'country'),'');
  doc text := nullif(upper(regexp_replace(coalesce(d->>'document',''),'[[:space:].-]','','g')),'');
  province text := nullif(btrim(d->>'province'),'');
  city text := nullif(btrim(d->>'city'),'');
  address text := nullif(btrim(d->>'address'),'');
  local boolean := coalesce(lower(country),'argentina')='argentina';
begin
  if (required and (country is null or doc is null or province is null or city is null or address is null))
    or (doc is not null and doc !~ (case when local then '^[0-9]{7,8}$' else '^[A-Z0-9]{5,20}$' end))
    or length(country)>60 or length(province)>80 or length(city)>100 or length(address)>160 then
    raise exception 'Datos del huésped inválidos' using errcode='22023';
  end if;
  return jsonb_build_object('dni',case when local then doc end,'passport',case when not local then doc end,
    'country',country,'province',province,'city',city,'address',address);
end $$;
revoke all on function private.guest_data(jsonb,boolean) from public,anon,authenticated;

create or replace function public.begin_checkout(p_request jsonb,p_ref text,p_contact jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  property uuid := (p_request->>'propertyId')::uuid;
  data jsonb;
  r jsonb;
begin
  if (select ask_guest_data from public.properties where id=property) then
    data := private.guest_data(p_contact,true);
  end if;
  r := public.begin_checkout_core(p_request,p_ref,p_contact);
  if data is not null then
    update public.guests g set dni=data->>'dni',passport=data->>'passport',country=data->>'country',
      province=data->>'province',city=data->>'city',address=data->>'address'
      from public.bookings b where b.property_id=property and b.code=r->>'code' and g.id=b.guest_id;
  end if;
  return r||jsonb_build_object('mercadoPago',coalesce((r->>'mercadoPago')::boolean,false)
    and private.is_pro(property));
end $$;

alter function public.booking_page(text) rename to booking_page_before_guest_data;
revoke all on function public.booking_page_before_guest_data(text) from public,anon,authenticated,service_role;
create function public.booking_page(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.booking_page_before_guest_data(p_slug)||jsonb_build_object('askGuestData',p.ask_guest_data)
  from public.properties p where p.slug=p_slug
$$;
revoke all on function public.booking_page(text) from public,anon,authenticated;
grant execute on function public.booking_page(text) to service_role;

create or replace function public.panel_detail(p uuid,booking uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.panel_detail_base(p,booking) || jsonb_build_object('variables',private.variables(b),
    'dni',g.dni,'passport',g.passport,'country',g.country,'province',g.province,'city',g.city,
    'address',g.address,'logo',a.logo_url)
  from public.bookings b
  join public.properties a on a.id=b.property_id
  left join public.guests g on g.id=b.guest_id
  where b.property_id=p and b.id=booking
$$;

create function public.save_guest_data(p uuid, booking uuid, data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare d jsonb; contact uuid;
begin
  if coalesce(private.staff(p) in ('owner','reception'),private.is_admin(),false)=false
    then raise insufficient_privilege; end if;
  select guest_id into contact from public.bookings where property_id=p and id=booking;
  if contact is null then raise insufficient_privilege; end if;
  d := private.guest_data(data,false);
  update public.guests set dni=d->>'dni',passport=d->>'passport',country=d->>'country',
    province=d->>'province',city=d->>'city',address=d->>'address' where property_id=p and id=contact;
  insert into public.audit_log(property_id,actor_id,entity,entity_id,action)
    values(p,auth.uid(),'guests',contact,'update');
end $$;
revoke execute on function public.save_guest_data(uuid,uuid,jsonb) from public,anon;
grant execute on function public.save_guest_data(uuid,uuid,jsonb) to authenticated;

create function public.set_ask_guest_data(p uuid, value boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform private.require_owner(p);
  update public.properties set ask_guest_data=coalesce(value,false) where id=p;
end $$;
revoke execute on function public.set_ask_guest_data(uuid,boolean) from public,anon;
grant execute on function public.set_ask_guest_data(uuid,boolean) to authenticated;

create or replace function public.panel_guests(p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_calendar(p);
  return (select coalesce(jsonb_agg(jsonb_build_object('guest',id,'name',name,'email',email,
    'phone',whatsapp,'dni',dni,'notes',notes,'preferences',preferences,'passport',passport,
    'country',country,'province',province,'city',city,'address',address) order by name,id),'[]')
    from public.guests where property_id=p);
end $$;
