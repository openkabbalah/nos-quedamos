-- Las tarifas son por tipo. Si ninguna unidad cubre la primera salida válida,
-- tampoco puede cubrir una posterior (el intervalo sólo crece).
create or replace function public.booking_calendar(p_property uuid,p_month date,p_start date default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  desde date; plan uuid; t record; precios bigint[]; minimos int[];
  entradas boolean[]; salidas boolean[]; cierres boolean[];
  resultado bigint[]:=array_fill(null::bigint,array[31]);
  i int; j int; minimo int;
begin
  select (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date + min_advance_days
    into desde from public.properties where id=p_property;
  if not found or p_month+30<desde then return '{}'::jsonb; end if;
  -- Con entrada seleccionada se sigue validando cada salida exacta en el cotizador.
  if p_start is not null then
    if p_start<desde then return '{}'::jsonb; end if;
    return (select coalesce(jsonb_object_agg(d,price::text),'{}') from (
      select d,min((q.nightly->0->>'price')::bigint) price
      from generate_series(greatest(0,p_start+1-p_month),least(30,p_start+366-p_month)) n
      cross join lateral (select p_month+n as d) dias
      cross join lateral private.quote_types(p_property,p_start,d) q group by d
    ) opciones);
  end if;

  select r.id into plan from public.rate_plans r join public.properties p on p.id=r.property_id
    where p.id=p_property and (p.active_plan_id is null or r.id=p.active_plan_id)
    order by r.created_at,r.id limit 1;
  for t in select * from public.unit_types where property_id=p_property loop
    -- Una lectura por fecha y tipo para las 31 entradas y hasta 366 noches.
    select array_agg(coalesce(r.price,s.price,
             case when extract(isodow from d) in (5,6) then t.weekend_price end,t.base_price) order by d),
           array_agg(greatest(r.min_nights,s.min_nights,1) order by d),
           array_agg(not coalesce(r.closed_arrival,false) and
             (s.arrival_days is null or extract(isodow from d)=any(s.arrival_days)) order by d),
           array_agg(not coalesce(r.closed_departure,false) order by d),
           array_agg(coalesce(r.closed,false) order by d)
      into precios,minimos,entradas,salidas,cierres
      from (select p_month+generate_series(0,396) as d) dias
      left join public.rates r on r.property_id=p_property and r.unit_type_id=t.id
        and r.rate_plan_id=plan and r.day=d
      left join lateral (
        select * from public.seasons ss where ss.property_id=p_property
          and ss.unit_type_id=t.id and d between ss.starts_on and ss.ends_on
        order by ss.starts_on desc,ss.created_at desc,ss.id limit 1
      ) s on true;

    for i in greatest(1,desde-p_month+1)..31 loop
      continue when entradas[i] is not true or precios[i]>=resultado[i];
      minimo:=1;
      for j in i..i+365 loop
        exit when cierres[j] or precios[j] is null;
        minimo:=greatest(minimo,minimos[j]);
        exit when minimo>366;
        continue when j-i+1<minimo or not salidas[j+1];
        -- La salida no se cobra ni ocupa. Nunca combinar noches de unidades distintas.
        if exists(select from public.units u where u.property_id=p_property and u.unit_type_id=t.id
          and u.cleaning_status <> 'out_of_service' and not exists (
            select from private.occupancy o where o.unit_id=u.id and o.property_id=p_property
              and daterange(o.check_in,o.check_out,'[)') && daterange(p_month+i-1,p_month+j,'[)')
              and (o.expires_at is null or o.expires_at>statement_timestamp())
          )) then resultado[i]:=precios[i]; end if;
        exit;
      end loop;
    end loop;
  end loop;
  return (select coalesce(jsonb_object_agg(p_month+n-1,resultado[n]::text),'{}')
    from generate_series(1,31) n where resultado[n] is not null);
end $$;
