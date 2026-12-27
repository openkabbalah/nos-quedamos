-- Alertas independientes de la lista de espera por turnos. No se toma inventario.
create table public.availability_watches (
 id uuid primary key default gen_random_uuid(),
 property_id uuid not null references public.properties(id) on delete cascade,
 check_in date not null, check_out date not null,
 adults int not null check (adults between 1 and 100),
 children int not null check (children between 0 and 100),
 babies int not null check (babies between 0 and 100),
 pets int not null check (pets between 0 and 100),
 name text not null check (length(name) between 1 and 100),
 email text not null check (length(email)<=254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
 consent_at timestamptz not null default now(),
 expires_on date generated always as (check_in) stored,
 cancel_hash text unique not null check(cancel_hash ~ '^[0-9a-f]{64}$'),
 next_check timestamptz not null default now(),
 cancelled_at timestamptz, queued_at timestamptz, dispatched_at timestamptz,
 check (check_out-check_in between 1 and 366)
);
alter table public.availability_watches enable row level security;
revoke all on public.availability_watches from public,anon,authenticated,service_role;
create unique index watch_once on public.availability_watches
 (property_id,email,check_in,check_out,adults,children,babies,pets) where cancelled_at is null;
create index watch_due on public.availability_watches(next_check)
 where queued_at is null and cancelled_at is null;
create index watch_dates on public.availability_watches(property_id,check_in,check_out)
 where dispatched_at is null and cancelled_at is null;
create index watch_rate on public.availability_watches(email,consent_at);

create function private.watch_available(w public.availability_watches) returns boolean
language sql stable security definer set search_path='' as $$
 select public.booking_options(jsonb_build_object(
  'propertyId',w.property_id,'checkIn',w.check_in,'checkOut',w.check_out,
  'adults',w.adults,'children',w.children,'babies',w.babies,'pets',w.pets,
  'extras','[]'::jsonb,'coupon','')) <> '[]'::jsonb
$$;

create function public.watch_create(payload jsonb, digest text) returns text
language plpgsql security definer set search_path='' as $$
declare w public.availability_watches; p public.properties;
begin
 if payload->'consent' is distinct from 'true'::jsonb then raise invalid_parameter_value; end if;
 w.property_id:=(payload->>'propertyId')::uuid;
 w.check_in:=(payload->>'checkIn')::date; w.check_out:=(payload->>'checkOut')::date;
 w.adults:=(payload->>'adults')::int; w.children:=(payload->>'children')::int;
 w.babies:=(payload->>'babies')::int; w.pets:=(payload->>'pets')::int;
 w.email:=lower(trim(payload->>'email')); w.name:=trim(payload->>'name');
 select * into p from public.properties where id=w.property_id and status='active' and show_waitlist;
 if not found or w.check_in<private.dia_cordoba()+greatest(1,p.min_advance_days)
  or w.check_out-w.check_in not between 1 and 366 or w.pets>p.max_pets
  or public.booking_page(p.slug) is null then return 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(w.email,0));
 if (select count(*) from public.availability_watches where email=w.email and consent_at>now()-interval '1 hour')>=10
 then return 'limited'; end if;
 if private.watch_available(w) then return 'available'; end if;
 insert into public.availability_watches(property_id,check_in,check_out,adults,children,babies,pets,name,email,cancel_hash)
 values(w.property_id,w.check_in,w.check_out,w.adults,w.children,w.babies,w.pets,w.name,w.email,digest)
 on conflict do nothing;
 return case when found then 'created' else 'duplicate' end;
end $$;

create function public.watch_cancel(digest text) returns void
language sql security definer set search_path='' as $$
 update public.availability_watches set cancelled_at=now()
 where cancel_hash=digest and cancelled_at is null and dispatched_at is null
$$;

create function public.watch_counts(p uuid, page_no int) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_agg(x),'[]') from (
  select check_in,check_out,count(distinct email) as waiting
  from public.availability_watches
  where property_id=p and expires_on>private.dia_cordoba() and cancelled_at is null and dispatched_at is null
  group by check_in,check_out order by check_in,check_out limit 11 offset greatest(0,page_no-1)::bigint*10
 ) x);
end $$;

-- La cola compartida guarda solo un marcador. El historial del equipo nunca recibe el contacto.
create function private.check_watches() returns void
language plpgsql security definer set search_path='' as $$
declare w public.availability_watches; prop public.properties;
begin
 for w in select * from public.availability_watches
   where cancelled_at is null and queued_at is null and expires_on>private.dia_cordoba() and next_check<=now()
   order by next_check,id limit 50 for update skip locked
 loop
  update public.availability_watches set next_check=now()+interval '5 minutes' where id=w.id;
  select * into prop from public.properties where id=w.property_id and status='active' and show_waitlist;
  if not found or not private.watch_available(w) or public.booking_page(prop.slug) is null then continue; end if;
  insert into public.message_log(id,property_id,event,channel,recipient,sender,body,status,delivery_key)
   values(w.id,w.property_id,'Se liberaron tus fechas','email','',prop.name,'','queued','availability/'||w.id)
   on conflict(delivery_key) do nothing;
  update public.availability_watches set queued_at=now() where id=w.id;
 end loop;
end $$;

-- Mantener el contrato del consumidor actual y sus bloqueos. Resolver el destinatario solo al entregar.
alter function public.claim_mail_for_delivery() rename to claim_mail_before_watches;
revoke execute on function public.claim_mail_before_watches() from public,anon,authenticated,service_role;
create function public.claim_mail_for_delivery()
returns table(id uuid,sender text,event text,recipient text,body text,attempts integer,created_at timestamptz,reply_to text,mail_summary jsonb)
language plpgsql security definer set search_path='' as $$
declare mail record; w public.availability_watches; slug text;
begin
 for mail in select * from public.claim_mail_before_watches() loop
  if mail.event='Se liberaron tus fechas' and mail.recipient='' then
   select a.* into w from public.availability_watches a where a.id=mail.id for update;
   if not found or w.cancelled_at is not null or w.expires_on<=private.dia_cordoba() or w.dispatched_at is not null then
    update public.message_log m set status=case when w.dispatched_at is null then 'cancelled' else 'failed' end where m.id=mail.id;
    continue;
   end if;
   select p.slug into slug from public.properties p where p.id=w.property_id and p.status='active' and p.show_waitlist;
   if not found or public.booking_page(slug) is null or not private.watch_available(w) then
    -- Ya no hay lugar. No consumir un intento ni emitir un aviso desactualizado.
    update public.message_log m set status='queued',attempts=0,retry_at=now()+interval '5 minutes' where m.id=mail.id;
    continue;
   end if;
   -- Ante una respuesta incierta del proveedor, priorizar no duplicar el correo.
   update public.availability_watches a set dispatched_at=now() where a.id=w.id;
   mail.recipient:=w.email;
   mail.body:='Hay lugar del '||to_char(w.check_in,'DD/MM/YYYY')||' al '||to_char(w.check_out,'DD/MM/YYYY')||
    E'. Este aviso no reserva ni bloquea la unidad. La disponibilidad puede cambiar.\nVolvé a consultar y reservá acá:\n{app}/'||
    slug||'?desde='||w.check_in||'&hasta='||w.check_out||'&personas='||w.adults||
    '&ninos='||w.children||'&bebes='||w.babies||'&mascotas='||w.pets||E'\nEste es el único correo para esta solicitud.';
  end if;
  return query select mail.id,mail.sender,mail.event,mail.recipient,mail.body,mail.attempts,mail.created_at,mail.reply_to,mail.mail_summary;
 end loop;
end $$;
revoke all on function private.watch_available(public.availability_watches),private.check_watches(),
 public.watch_create(jsonb,text),public.watch_cancel(text),public.watch_counts(uuid,int),
 public.claim_mail_for_delivery() from public,anon,authenticated;
grant execute on function public.watch_counts(uuid,int) to authenticated;
grant execute on function public.watch_create(jsonb,text),public.watch_cancel(text),public.claim_mail_for_delivery() to service_role;

do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
  perform cron.schedule('availability-watches','* * * * *','select private.check_watches()');
 end if;
end $$;
