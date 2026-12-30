-- Fechas Libres: condiciones que pone el alojamiento, como el mínimo de noches.
alter table public.offers add column terms text check (length(terms) <= 200);

create or replace function public.offer_owner(op text, digest text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.offers;
begin
 if op='create' then
   if payload->'consent' is distinct from 'true'::jsonb then raise invalid_parameter_value; end if;
   insert into public.offers(token_hash,name,locality,whatsapp,guests,photo,channel,per_person,terms)
   values(digest,payload->>'name',payload->>'locality',payload->>'whatsapp',(payload->>'guests')::int,
     payload->>'photo',payload->>'channel',coalesce((payload->>'perPerson')::boolean,false),
     nullif(btrim(payload->>'terms'),'')) returning * into o;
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

create or replace function public.offer_public() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(x.item order by x.starts),'[]') from (
   select d.starts, jsonb_build_object('id',d.id,'name',o.name,'locality',o.locality,'guests',o.guests,'perPerson',o.per_person,'terms',o.terms,
     'photo',o.photo,'from',d.starts,'to',d.ends,'normal',d.normal_price/100,'price',d.price/100) item
   from public.offer_dates d join public.offers o on o.id=d.offer_id
   where o.active and d.approved and d.removed_at is null
     and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date
   order by d.starts limit 200) x
$$;
