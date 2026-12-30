-- Fechas Libres desde el panel: una ficha por tipo de unidad, que se oculta sola cuando se reserva.
alter table public.offers
  add column property_id uuid references public.properties(id),
  add column unit_type_id uuid references public.unit_types(id) on delete set null;
create unique index offers_unit_type on public.offers(property_id,unit_type_id) where unit_type_id is not null;

-- Libre si al menos una unidad del tipo no tiene ninguna ocupación vigente en esas noches.
create function private.offer_free(target uuid, starts date, ends date) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.units u where u.unit_type_id=target and not exists(
   select from private.occupancy o where o.unit_id=u.id and (o.expires_at is null or o.expires_at>now())
     and daterange(o.check_in,o.check_out,'[)') && daterange(starts,ends,'[)')))
$$;

create or replace function public.offer_public() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(x.item order by x.starts),'[]') from (
   select d.starts, jsonb_build_object('id',d.id,'offer',o.id,'name',o.name,'locality',o.locality,'guests',o.guests,
     'perPerson',o.per_person,'terms',o.terms,'details',o.details,
     'photo',o.photo,'from',d.starts,'to',d.ends,'normal',d.normal_price/100,'price',d.price/100) item
   from public.offer_dates d join public.offers o on o.id=d.offer_id
   where o.active and d.approved and d.removed_at is null
     and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date
     and (o.property_id is null or private.offer_free(o.unit_type_id,d.starts,d.ends))
   order by d.starts limit 200) x
$$;

create function public.panel_offers(p uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'America/Argentina/Cordoba')::date;
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 return jsonb_build_object(
  'whatsapp',(select whatsapp from public.properties where id=p),
  'today',today,
  'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'price',t.base_price/100,
     'busy',coalesce((select jsonb_agg(n.d::date order by n.d) from generate_series(today,today+365,interval '1 day') n(d)
        where not private.offer_free(t.id,n.d::date,n.d::date+1)),'[]')) order by t.name)
    from public.unit_types t where t.property_id=p and exists(select from public.units u where u.unit_type_id=t.id)),'[]'),
  'offers',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'offer',o.id,'unit',t.name,'from',d.starts,'to',d.ends,
     'normal',d.normal_price/100,'price',d.price/100,'booked',not private.offer_free(o.unit_type_id,d.starts,d.ends))
     order by d.starts)
    from public.offer_dates d join public.offers o on o.id=d.offer_id join public.unit_types t on t.id=o.unit_type_id
    where o.property_id=p and o.active and d.removed_at is null and d.ends>today),'[]'));
end $$;

create function public.panel_offer_publish(p uuid, unit_type uuid, starts date, ends date, normal int, price int, phone text)
returns void language plpgsql security definer set search_path='' as $$
declare a public.properties; t public.unit_types; o public.offers; town text; photos text[];
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 if exists(select from public.properties x join public.organizations g on g.id=x.organization_id
   where x.id=p and g.expires_at<=now()) then raise insufficient_privilege; end if;
 select * into strict a from public.properties where id=p;
 select * into strict t from public.unit_types where id=unit_type and property_id=p;
 if not private.offer_free(t.id,starts,ends) then raise exception 'Fechas ocupadas' using errcode='23P01'; end if;
 town:=left(coalesce(nullif(concat_ws(', ',nullif(a.locality,''),nullif(a.province,'')),''),nullif(a.location,''),'Argentina'),100);
 photos:=array(select u from unnest(coalesce(t.photos,'{}')||coalesce(a.gallery,'{}')) u where u ~ '^https?://' limit 4);
 select * into o from public.offers where property_id=p and unit_type_id=t.id for update;
 if found and not o.active then raise insufficient_privilege; end if;
 if not found then
   insert into public.offers(token_hash,name,locality,whatsapp,channel,property_id,unit_type_id)
   values(encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),left(a.name,100),town,phone,'web',p,t.id)
   returning * into o;
 end if;
 update public.offers set name=left(a.name,100), locality=town, whatsapp=phone, guests=least(t.capacity,100),
   photo=photos[1], details=jsonb_strip_nulls(jsonb_build_object(
     'photos',case when cardinality(photos)>1 then to_jsonb(photos[2:]) end,
     'checkin',to_char(a.check_in,'HH24:MI'),'checkout',to_char(a.check_out,'HH24:MI'),
     'about',nullif(left(coalesce(t.description,a.description,''),500),''),
     'deposit',case when a.deposit_percent>0 then trim_scale(a.deposit_percent)||'%' end))
 where id=o.id;
 -- Una fecha que se pisa con otra ya publicada la reemplaza.
 update public.offer_dates d set removed_at=now() where d.offer_id=o.id and d.removed_at is null
   and daterange(d.starts,d.ends,'[)') && daterange(panel_offer_publish.starts,panel_offer_publish.ends,'[)');
 perform private.offer_add(o.id,jsonb_build_array(jsonb_build_object('from',starts,'to',ends,'normal',normal,'price',price)));
end $$;

create function public.panel_offer_remove(p uuid, target uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 update public.offer_dates d set removed_at=now() from public.offers o
   where d.id=target and o.id=d.offer_id and o.property_id=p and d.removed_at is null;
end $$;

revoke execute on function private.offer_free(uuid,date,date) from public,anon,authenticated;
revoke execute on function public.panel_offers(uuid),public.panel_offer_publish(uuid,uuid,date,date,int,int,text),
  public.panel_offer_remove(uuid,uuid) from public,anon;
grant execute on function public.panel_offers(uuid),public.panel_offer_publish(uuid,uuid,date,date,int,int,text),
  public.panel_offer_remove(uuid,uuid) to authenticated;
