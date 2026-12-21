-- listed tenía default true. Ni ese valor ni un guardado del panel anterior
-- constituyen consentimiento para publicar en el directorio.
alter table public.properties add column directory_opt_in boolean not null default false;
alter table public.properties alter column listed set default false;

alter function public.save_setting(uuid,text,uuid,jsonb,boolean) rename to save_setting_before_directory;
revoke execute on function public.save_setting_before_directory(uuid,text,uuid,jsonb,boolean) from public,anon,authenticated;
create function public.save_setting(p uuid, section text, item uuid, fields jsonb, removing boolean default false)
returns void language plpgsql security definer set search_path='' as $$
begin
 if section='properties' and fields ? 'directory_opt_in' then
   if private.staff(p) is distinct from 'owner' or removing or item is distinct from p
      or jsonb_typeof(fields->'directory_opt_in') is distinct from 'boolean' then
     raise insufficient_privilege;
   end if;
   update public.properties set directory_opt_in=(fields->>'directory_opt_in')::boolean where id=p;
   fields:=fields-'directory_opt_in';
   if fields='{}'::jsonb then return; end if;
 end if;
 perform public.save_setting_before_directory(p,section,item,fields,removing);
end $$;
revoke execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) from public,anon;
grant execute on function public.save_setting(uuid,text,uuid,jsonb,boolean) to authenticated;

create view private.directory_properties as
 select p.id,p.slug,p.name,p.locality,p.location,p.province,p.gallery,p.max_pets,p.min_advance_days
 from public.properties p join public.organizations o on o.id=p.organization_id
 where p.directory_opt_in and p.status='active' and o.subscription_status in ('active','trial')
   and (o.expires_at is null or o.expires_at>now())
   and exists(select from public.units u where u.property_id=p.id and u.cleaning_status<>'out_of_service');
revoke all on private.directory_properties from public,anon,authenticated;
create function public.directory_slugs() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(slug order by slug),'[]') from private.directory_properties
$$;
revoke execute on function public.directory_slugs() from public;
grant execute on function public.directory_slugs() to anon,authenticated,service_role;

-- Una unidad para todo el grupo. Si hay fechas, cotizar la estadía completa
-- con el mismo inventario, cierres, recargos y promociones que el motor.
create or replace function public.property_directory(filters jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' set statement_timeout='5s' as $$
declare
 llegada date:=(filters->>'desde')::date;
 salida date:=(filters->>'hasta')::date;
 hoy date:=(statement_timestamp() at time zone 'America/Argentina/Cordoba')::date;
 personas int:=coalesce((filters->>'personas')::int,1);
 result jsonb;
begin
 if (llegada is null)<>(salida is null) or llegada<hoy or not isfinite(llegada)
   or not isfinite(salida) or salida-llegada not between 1 and 366 or personas not between 1 and 100 then
   return '{"total":0,"items":[]}'::jsonb;
 end if;
  with eligible as (
    select p.id,p.name,p.slug,p.max_pets,p.gallery[1] as photo,
      coalesce(p.locality,case when p.location ~ '^[[:alpha:] .''-]+(, *[[:alpha:] .''-]+)?$'
        then trim(split_part(p.location,',',1)) end) as locality,
      coalesce(p.province,case when p.location ~ ', *[[:alpha:] .''-]+$'
        then trim(regexp_replace(p.location,'^.*,','')) end) as province
    from private.directory_properties p
    where (llegada is null or llegada>=hoy+p.min_advance_days)
      and (filters->>'mascotas' is distinct from '1' or p.max_pets>0)
      and strpos(private.directory_text(p.name),private.directory_text(filters->>'nombre'))>0
  ), matches as (
    select e.name,e.slug,e.locality,e.province,e.max_pets,
      coalesce(e.photo,details.photo) as photo,details.price,details.capacity,details.amenities
    from eligible e
    cross join lateral (
      select min(tarifa.importe) as price,max(t.capacity) as capacity,
        (array_agg(t.photos[1] order by t.name) filter(where t.photos[1] is not null))[1] as photo,
        coalesce(array_agg(distinct trim(service) order by trim(service))
          filter(where trim(service)<>''),'{}') as amenities
      from (
        select t.id,least(t.base_price,t.weekend_price) +
          greatest(0,personas-coalesce(t.included_guests,t.capacity))*t.extra_guest_price as importe
        from public.unit_types t where llegada is null and t.property_id=e.id
          and exists(select from public.units u where u.property_id=e.id and u.unit_type_id=t.id
            and u.cleaning_status<>'out_of_service')
        union all
        select q.type_id,round((v.bruto-d.promo_discount)::numeric/(salida-llegada))::bigint
        from private.quote_types(e.id,llegada,salida) q
        cross join lateral (select q.base_total+greatest(0,personas-q.included)*q.extra_price*(salida-llegada) as bruto) v
        cross join lateral private.descuentos_reserva(e.id,llegada,salida,v.bruto,array[q.type_id],null,null) d
        where llegada is not null and q.capacity>=personas
      ) tarifa
      join public.unit_types t on t.id=tarifa.id
      left join lateral unnest(t.amenities) service on true
      where t.capacity>=personas
        and not exists (
          select from jsonb_array_elements_text(filters->'servicios') f
          where not exists (
            select from unnest(t.amenities) a
            where private.directory_text(a) ~ case f
              when 'pileta' then '\m(pileta|piscina)\M'
              when 'wifi' then 'wi[- ]?fi'
              when 'aire' then 'aire acondicionado'
              when 'parrilla' then '\m(parrilla|asador)\M'
              when 'cochera' then '\m(cochera|estacionamiento)\M'
            end
          )
        )
    ) details
    where strpos(private.directory_text(concat_ws(' ',e.locality,e.province)),private.directory_text(filters->>'zona'))>0
      and details.capacity is not null
      and (filters->>'precio' is null or details.price<=(filters->>'precio')::numeric*100)
  ), ordered as (
    select *,row_number() over(order by
      case when filters->>'orden'='asc' then price end asc nulls last,
      case when filters->>'orden'='desc' then price end desc nulls last,name,slug) as pos
    from matches
  )
  select jsonb_build_object('total',(select count(*) from matches),
    'items',coalesce((select jsonb_agg((to_jsonb(page)-'pos')||jsonb_build_object('price',page.price::text) order by pos)
      from (select * from ordered order by pos limit 12
        offset greatest(0,coalesce((filters->>'pagina')::int,1)-1)::bigint*12) page),'[]')) into result;
  return result;
end $$;
