-- Fechas Libres: ofertas por fechas que publica cada alojamiento. Independiente del inventario.
create table public.offers (
 id uuid primary key default gen_random_uuid(),
 token_hash text unique not null check (token_hash ~ '^[0-9a-f]{64}$'),
 active boolean not null default true,
 name text not null check (length(name) between 1 and 100),
 locality text not null check (length(locality) between 1 and 100),
 whatsapp text not null check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
 guests integer check (guests between 1 and 100),
 photo text check (photo ~ '^https?://'),
 channel text not null check (channel in ('web','whatsapp')),
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);
create table public.offer_dates (
 id uuid primary key default gen_random_uuid(),
 offer_id uuid not null references public.offers on delete cascade,
 starts date not null, ends date not null,
 -- Montos en centavos; las funciones reciben y devuelven pesos.
 normal_price bigint not null check (normal_price between 100 and 10000000000),
 price bigint not null check (price >= 100 and price < normal_price),
 approved boolean not null default false,
 removed_at timestamptz,
 clicks integer not null default 0,
 created_at timestamptz not null default now(),
 check (ends > starts and ends - starts <= 60)
);
create index offer_dates_live on public.offer_dates(ends) where removed_at is null;
create index offer_dates_offer on public.offer_dates(offer_id);
alter table public.offers enable row level security;
alter table public.offer_dates enable row level security;
revoke all on public.offers,public.offer_dates from public,anon,authenticated,service_role;

create function private.offer_add(target uuid, dates jsonb) returns void
language plpgsql set search_path='' as $$
declare today date:=(now() at time zone 'America/Argentina/Cordoba')::date; d jsonb;
begin
 if jsonb_typeof(dates) is distinct from 'array' or jsonb_array_length(dates) not between 1 and 5
   then raise invalid_parameter_value; end if;
 for d in select * from jsonb_array_elements(dates) loop
   if (d->>'from')::date<today or (d->>'from')::date>today+365 then raise invalid_parameter_value; end if;
   insert into public.offer_dates(offer_id,starts,ends,normal_price,price)
     values(target,(d->>'from')::date,(d->>'to')::date,(d->>'normal')::bigint*100,(d->>'price')::bigint*100);
 end loop;
 if (select count(*) from public.offer_dates where offer_id=target and removed_at is null and ends>=today)>10
   then raise invalid_parameter_value; end if;
end $$;

create function private.offer_detail(o public.offers) returns jsonb language sql stable set search_path='' as $$
 select (to_jsonb(o)-'token_hash') || jsonb_build_object('dates',coalesce((
   select jsonb_agg(jsonb_build_object('id',d.id,'from',d.starts,'to',d.ends,'normal',d.normal_price/100,
     'price',d.price/100,'approved',d.approved,'clicks',d.clicks) order by d.starts)
   from public.offer_dates d where d.offer_id=o.id and d.removed_at is null
     and d.ends>=(now() at time zone 'America/Argentina/Cordoba')::date),'[]'))
$$;

create function public.offer_owner(op text, digest text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.offers;
begin
 if op='create' then
   if payload->'consent' is distinct from 'true'::jsonb then raise invalid_parameter_value; end if;
   insert into public.offers(token_hash,name,locality,whatsapp,guests,photo,channel)
   values(digest,payload->>'name',payload->>'locality',payload->>'whatsapp',(payload->>'guests')::int,
     payload->>'photo',payload->>'channel') returning * into o;
   perform private.offer_add(o.id,payload->'dates');
 else
   select * into o from public.offers where token_hash=digest and active for update;
   if not found then return null; end if;
   if op='add' then
     perform private.offer_add(o.id,payload->'dates');
   elsif op='remove' then
     update public.offer_dates set removed_at=now()
       where id=(payload->>'id')::uuid and offer_id=o.id and removed_at is null;
   elsif op<>'read' then raise invalid_parameter_value;
   end if;
 end if;
 return private.offer_detail(o);
end $$;

create function public.offer_public() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(x.item order by x.starts),'[]') from (
   select d.starts, jsonb_build_object('id',d.id,'name',o.name,'locality',o.locality,'guests',o.guests,
     'photo',o.photo,'from',d.starts,'to',d.ends,'normal',d.normal_price/100,'price',d.price/100) item
   from public.offer_dates d join public.offers o on o.id=d.offer_id
   where o.active and d.approved and d.removed_at is null
     and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date
   order by d.starts limit 200) x
$$;

create function public.offer_contact(target uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
 update public.offer_dates d set clicks=clicks+1 from public.offers o
 where d.id=target and o.id=d.offer_id and o.active and d.approved and d.removed_at is null
   and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date
 returning jsonb_build_object('whatsapp',o.whatsapp,'from',d.starts,'to',d.ends) into r;
 return r;
end $$;

create function public.offer_moderate(action text, target uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 if action='approve' then
   update public.offer_dates set approved=true where offer_id=target and removed_at is null;
 elsif action='reject' then
   update public.offer_dates set removed_at=now() where offer_id=target and not approved and removed_at is null;
 elsif action='remove' then
   update public.offers set active=false where id=target;
 elsif action<>'list' then raise invalid_parameter_value;
 end if;
 return (select coalesce(jsonb_agg(private.offer_detail(x)),'[]') from (
   select o.* from public.offers o where o.active order by
     exists(select from public.offer_dates d where d.offer_id=o.id and not d.approved and d.removed_at is null) desc,
     o.created_at desc limit 100) x);
end $$;

-- El bot publica sobre el resumen mostrado en otro turno, igual que con los avisos.
create function public.wa_publicar_oferta(mid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare m public.lead_mensajes; l public.leads; draft jsonb;
begin
 select * into m from public.lead_mensajes where id=mid for update;
 if not found or m.bot_pendiente is null or m.autor<>'lead'
   or lower(btrim(m.texto))!~'^((si|sí|dale|ok),? )?(publicar+|publicalo|publicala|publícalo|publícala|publica|publicá)( (gratis|por favor|porfa))?[^[:alnum:]]*$'
   or m.created_at<=clock_timestamp()-interval '24 hours'
 then return false; end if;
 select * into strict l from public.leads where id=m.lead_id for update;
 draft:=l.bot_estado->'oferta';
 if not l.bot_activo or l.bot_baja is not null or draft->'payload' is null or draft->>'digest' is null
    or l.bot_estado->>'turno'=mid::text
    or not exists(select from public.lead_mensajes b where b.lead_id=l.id and b.autor='bot'
      and b.texto='Vista previa de oferta' and b.created_at>=
      (select created_at from public.lead_mensajes where id=(l.bot_estado->>'turno')::uuid))
 then return false; end if;
 perform public.offer_owner('create',draft->>'digest',draft->'payload');
 update public.leads set bot_estado=coalesce(draft->'previous','{}') where id=l.id;
 return true;
end $$;

revoke execute on function private.offer_add(uuid,jsonb),private.offer_detail(public.offers) from public,anon,authenticated;
revoke execute on function public.offer_owner(text,text,jsonb),public.offer_public(),public.offer_contact(uuid),
  public.offer_moderate(text,uuid),public.wa_publicar_oferta(uuid) from public,anon,authenticated;
grant execute on function public.offer_owner(text,text,jsonb),public.offer_public(),public.offer_contact(uuid),
  public.wa_publicar_oferta(uuid) to service_role;
grant execute on function public.offer_moderate(text,uuid) to authenticated;
