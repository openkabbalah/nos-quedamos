-- Ofertas cargadas por el formulario público que el dueño suma a su sistema, con aprobación del admin.
alter table public.offers
  add column claim_property uuid references public.properties(id),
  add column claim_unit uuid references public.unit_types(id) on delete set null;
-- Un tipo de unidad puede reunir varias publicaciones.
drop index public.offers_unit_type;
create index offers_unit on public.offers(property_id,unit_type_id) where property_id is not null;

do $$
declare def text:=pg_get_functiondef('public.panel_offer_publish(uuid,uuid,date,date,integer,integer,text)'::regprocedure);
  cambios text[]:=array[
    ['unit_type_id=t.id for update','unit_type_id=t.id order by active desc,created_at limit 1 for update'],
    ['d.offer_id=o.id and d.removed_at is null',
     'd.offer_id in (select x.id from public.offers x where x.property_id=p and x.unit_type_id=t.id) and d.removed_at is null']];
  i int;
begin
 for i in 1..array_length(cambios,1) loop
   if position(cambios[i][1] in def)=0 then raise exception 'No se encontró %',cambios[i][1]; end if;
   def:=replace(def,cambios[i][1],cambios[i][2]);
 end loop;
 execute def;
end $$;

-- El WhatsApp no está verificado: solo sugiere. Se comparan los últimos 7 dígitos.
create function private.offer_loose(p uuid) returns setof public.offers
language sql stable security definer set search_path='' as $$
 select o.* from public.offers o join public.properties a on a.id=p
 where o.property_id is null and o.active and not o.per_person
   and length(regexp_replace(coalesce(a.whatsapp,''),'\D','','g'))>=7
   and right(regexp_replace(o.whatsapp,'\D','','g'),7)=right(regexp_replace(a.whatsapp,'\D','','g'),7)
   and exists(select from public.offer_dates d where d.offer_id=o.id and d.removed_at is null
     and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date)
$$;

create function public.panel_offers_loose(p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'name',o.name,
   'pending',o.claim_property is not distinct from p,
   'dates',(select jsonb_agg(jsonb_build_object('from',d.starts,'to',d.ends,'price',d.price/100) order by d.starts)
     from public.offer_dates d where d.offer_id=o.id and d.removed_at is null
       and d.ends>(now() at time zone 'America/Argentina/Cordoba')::date)) order by o.created_at)
   from private.offer_loose(p) o),'[]');
end $$;

create function public.panel_offer_claim(p uuid, target uuid, unit_type uuid) returns void
language plpgsql security definer set search_path='' as $$
declare o public.offers;
begin
 if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
 perform 1 from public.unit_types where id=unit_type and property_id=p;
 if not found then raise invalid_parameter_value; end if;
 select * into o from private.offer_loose(p) x where x.id=target;
 if not found then raise invalid_parameter_value; end if;
 update public.offers set claim_property=p, claim_unit=unit_type where id=target;
 begin
   insert into private.fer_avisos(ref,title,body,path)
   select 'vinculo:'||target||':'||p,'Aprobar vinculación de oferta',
     concat_ws(' · ',o.name,o.whatsapp,'pide: '||a.name,a.whatsapp),'/admin/ofertas'
     from public.properties a where a.id=p
   on conflict (ref) do update set sent_at=null, attempts=0, retry_at=now();
   perform private.fer_despachar();
 exception when others then raise warning 'No se pudo encolar el aviso de vinculación';
 end;
end $$;

create function public.offer_claims() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'name',o.name,'whatsapp',o.whatsapp,
   'property',a.name,'propertyWhatsapp',a.whatsapp,'unit',t.name) order by o.created_at)
   from public.offers o join public.properties a on a.id=o.claim_property
   join public.unit_types t on t.id=o.claim_unit
   where o.active and o.property_id is null),'[]');
end $$;

create function public.offer_claim_decide(target uuid, ok boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 if ok then
   update public.offers set property_id=claim_property, unit_type_id=claim_unit,
     claim_property=null, claim_unit=null
     where id=target and property_id is null and claim_property is not null and claim_unit is not null;
 else
   update public.offers set claim_property=null, claim_unit=null where id=target and property_id is null;
 end if;
end $$;

revoke execute on function private.offer_loose(uuid) from public,anon,authenticated;
revoke execute on function public.panel_offers_loose(uuid),public.panel_offer_claim(uuid,uuid,uuid),
  public.offer_claims(),public.offer_claim_decide(uuid,boolean) from public,anon;
grant execute on function public.panel_offers_loose(uuid),public.panel_offer_claim(uuid,uuid,uuid),
  public.offer_claims(),public.offer_claim_decide(uuid,boolean) to authenticated;
