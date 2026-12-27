-- Publicar primero la web. Los avisos anteriores conservan ip_hash nulo.
alter table public.availability_watches add column ip_hash text check(ip_hash ~ '^[0-9a-f]{64}$');
create index watch_ip_recent on public.availability_watches(ip_hash,consent_at) where ip_hash is not null;

create or replace function public.watch_create(payload jsonb, digest text) returns text
language plpgsql security definer set search_path='' as $$
declare w public.availability_watches; p public.properties;
begin
 if payload->'consent' is distinct from 'true'::jsonb then raise invalid_parameter_value; end if;
 w.ip_hash:=payload->>'ipHash';
 if w.ip_hash is null or w.ip_hash !~ '^[0-9a-f]{64}$' then return 'invalid'; end if;
 w.property_id:=(payload->>'propertyId')::uuid;
 w.check_in:=(payload->>'checkIn')::date; w.check_out:=(payload->>'checkOut')::date;
 w.adults:=(payload->>'adults')::int; w.children:=(payload->>'children')::int;
 w.babies:=(payload->>'babies')::int; w.pets:=(payload->>'pets')::int;
 w.email:=lower(trim(payload->>'email')); w.name:=trim(payload->>'name');
 select * into p from public.properties where id=w.property_id and status='active' and show_waitlist;
 if not found or w.check_in<private.dia_cordoba()+greatest(1,p.min_advance_days)
  or w.check_out-w.check_in not between 1 and 366 or w.pets>p.max_pets
  or public.booking_page(p.slug) is null then return 'invalid'; end if;
 -- Serializar altas de la misma IP incluso con correos distintos.
 perform pg_advisory_xact_lock(19012027,hashtext(w.ip_hash));
 if (select count(*) from public.availability_watches where ip_hash=w.ip_hash and consent_at>now()-interval '1 hour')>=10
 then return 'limited'; end if;
 perform pg_advisory_xact_lock(hashtextextended(w.email,0));
 if (select count(*) from public.availability_watches where email=w.email and consent_at>now()-interval '1 hour')>=10
 then return 'limited'; end if;
 if private.watch_available(w) then return 'available'; end if;
 insert into public.availability_watches(property_id,check_in,check_out,adults,children,babies,pets,name,email,cancel_hash,ip_hash)
 values(w.property_id,w.check_in,w.check_out,w.adults,w.children,w.babies,w.pets,w.name,w.email,digest,w.ip_hash)
 on conflict do nothing;
 return case when found then 'created' else 'duplicate' end;
end $$;
revoke execute on function public.watch_create(jsonb,text) from public,anon,authenticated;
grant execute on function public.watch_create(jsonb,text) to service_role;
