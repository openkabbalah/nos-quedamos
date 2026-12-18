-- La cotización compara paquetes disponibles. Al reprogramar, la base es la
-- suma de los precios congelados de las unidades que ya tiene la reserva.
create function private.descuentos_reserva(p_property uuid, p_check_in date, p_check_out date,
  lodging bigint, types uuid[], p_coupon text, p_guest_id uuid, actual uuid default null)
returns table(promotion_id uuid,promotion_name text,code text,promo_discount bigint,coupon_discount bigint)
language sql stable set search_path='' as $$
  with fechas as (
    select (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date as hoy
  ), promo as (
    select pr.id,pr.name,private.discount(lodging,pr.amount,pr.percent) as ahorro
    from public.promotions pr cross join fechas
    where pr.property_id=p_property and pr.active and case pr.kind
      when 'long_stay' then p_check_out-p_check_in >= (pr.conditions->>'min_nights')::int
      when 'early' then p_check_in-hoy >= (pr.conditions->>'min_days')::int
      when 'last_minute' then p_check_in-hoy <= (pr.conditions->>'max_days')::int
      when 'weekdays' then (pr.conditions->'days') @> (
        select jsonb_agg(distinct extract(isodow from p_check_in+i))
        from generate_series(0,least(p_check_out-p_check_in-1,6)) as i)
    end
    order by ahorro desc,pr.id limit 1
  ), cupon as (
    select c.* from public.coupons c cross join fechas
    where c.property_id=p_property and c.code=nullif(btrim(p_coupon),'')
      and (c.valid_from is null or c.valid_from<=hoy)
      and (c.valid_until is null or hoy<=c.valid_until)
      and (c.travel_from is null or c.travel_from<=p_check_in)
      and (c.travel_until is null or p_check_out-1<=c.travel_until)
      and lodging>=coalesce(c.minimum_amount,0)
      and (c.unit_type_ids is null or types <@ c.unit_type_ids)
      -- Al mover ya se consumió un uso. No volver a contarlo ni incrementarlo.
      and (c.max_uses is null or c.uses < c.max_uses or actual is not null)
      and (c.max_per_guest is null or p_guest_id is null or exists (
        select from public.guests buyer where buyer.property_id=p_property and buyer.id=p_guest_id
          and c.max_per_guest > (select count(*) from public.bookings b
            join public.guests g on g.id=b.guest_id
            where b.property_id=p_property and b.coupon_id=c.id and b.id is distinct from actual
              and (g.id=p_guest_id or (actual is not null and lower(g.email)=lower(buyer.email)))
              and b.status not in ('cancelled','expired'))))
  ), opciones as (
    select pr.id,pr.name,c.code,c.stackable,coalesce(pr.ahorro,0) as mejor,
      private.discount(lodging-case when c.stackable then coalesce(pr.ahorro,0) else 0 end,
                       c.amount,c.percent) as ahorro_cupon
    from fechas left join promo pr on true left join cupon c on true
  )
  select o.id,o.name,o.code,
    case when not o.stackable and o.ahorro_cupon>o.mejor then 0 else o.mejor end,
    case when o.stackable or o.ahorro_cupon>o.mejor then o.ahorro_cupon else 0 end
  from opciones o
$$;
revoke all on function private.descuentos_reserva(uuid,date,date,bigint,uuid[],text,uuid,uuid) from public,anon,authenticated;

create or replace function public.quote(
  p_property uuid, p_check_in date, p_check_out date, p_adults integer,
  p_children integer default 0, p_babies integer default 0, p_pets integer default 0,
  p_extras jsonb default '[]', p_coupon text default null, p_guest_id uuid default null
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  prop public.properties;
  today date := (statement_timestamp() at time zone 'America/Argentina/Cordoba')::date;
  nights integer := p_check_out-p_check_in;
  people integer := p_adults+p_children;
  advance integer := p_check_in-today;
  pet_total bigint;
  extras_total bigint;
  result jsonb;
begin
  if nights is null or nights <= 0 or not isfinite(p_check_in) or not isfinite(p_check_out)
    or p_babies is null or people is null or p_adults < 1 or p_children < 0 or p_babies < 0
    or p_pets is null or p_pets < 0 then
    raise exception 'Fechas o huéspedes inválidos' using errcode='22023';
  end if;
  select * into prop from public.properties where id=p_property;
  if not found or advance < prop.min_advance_days or p_pets > prop.max_pets then
    return '[]';
  end if;
  pet_total := prop.pet_fee*p_pets*case when prop.pet_per_night then nights else 1 end;
  extras_total := private.quote_extras(p_property,p_check_in,p_check_out,people,p_extras);

  with discounts as (
    select b.*,d.* from private.quote_bundles(p_property,p_check_in,p_check_out,people) b
    cross join lateral private.descuentos_reserva(p_property,p_check_in,p_check_out,b.lodging,b.types,p_coupon,p_guest_id) d
  ), totals as (
    select *, lodging - promo_discount - coupon_discount + pet_total + extras_total as total
    from discounts
  ), amounts as (
    select *, least(lodging - promo_discount - coupon_discount,round((lodging - promo_discount - coupon_discount)*prop.deposit_percent/1000000)*10000)::bigint as deposit
    from totals
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'units',units, 'lodging',lodging::text, 'petFee',pet_total::text, 'extrasTotal',extras_total::text,
    'promotion',case when promo_discount>0 then jsonb_build_object(
      'id',promotion_id,'name',promotion_name,'discount',promo_discount::text) end,
    'coupon',case when coupon_discount>0 then jsonb_build_object(
      'code',code,'discount',coupon_discount::text) end,
    'couponStatus',case when nullif(btrim(p_coupon),'') is null then 'none'
      when code is null then 'ineligible' when coupon_discount>0 then 'applied' else 'not_better' end,
    'total',total::text,'deposit',deposit::text,'balance',(total-deposit)::text
  ) order by total,units),'[]') into result from amounts;
  return result;
end;
$$;

-- Las fechas de booking_units son una FK con ON UPDATE CASCADE y la cantidad
-- de precios debe coincidir siempre con las noches. Reponer las asignaciones en
-- una transacción evita estados intermedios y conserva sus identificadores.
create or replace function private.reschedule(b public.bookings,src uuid,dst uuid,d1 date,d2 date)
returns void language plpgsql set search_path='' as $$
declare
  lines public.booking_units[];
  line public.booking_units;
  t public.unit_types;
  prices bigint[];
  capacity_sum integer:=0;
  lodging bigint:=0;
  types uuid[]:='{}';
  coupon_code text;
  ahorro record;
  paid bigint;
  extras_total bigint;
  pet_total bigint;
  old_n integer:=b.check_out-b.check_in;
  n integer:=d2-d1;
  next_total bigint;
  target uuid;
begin
  if n is null or n<1 or n>366 or dst is null or not exists(
    select from public.booking_units where booking_id=b.id and unit_id=src)
    then raise invalid_parameter_value; end if;
  if exists(select from public.booking_extras e join public.extra_slots s on e.slot_id=s.id
      where e.booking_id=b.id and (s.starts_at at time zone 'America/Argentina/Cordoba')::date
        not between d1 and d2-1) then raise exception 'Turno fuera de la estadía'; end if;
  select array_agg(u order by unit_id) into lines from public.booking_units u where booking_id=b.id;
  delete from public.booking_units where booking_id=b.id;
  update public.bookings set check_in=d1,check_out=d2 where id=b.id;
  foreach line in array lines loop
    target:=case when line.unit_id=src then dst else line.unit_id end;
    select ut.* into strict t from public.units u join public.unit_types ut on ut.id=u.unit_type_id
      where u.id=target and u.property_id=b.property_id and u.cleaning_status<>'out_of_service';
    capacity_sum:=capacity_sum+t.capacity;
    select array_agg(case
      when n=old_n then line.nightly_prices[day-d1+1]
      when day>=b.check_in and day<b.check_out then line.nightly_prices[day-b.check_in+1]
      else price+case when cardinality(lines)=1 then
        greatest(0,b.adults+b.children-coalesce(t.included_guests,t.capacity))*t.extra_guest_price
        else 0 end end order by day) filter(where day<d2)
    into prices from private.panel_days(b.property_id,d1,d2) where type_id=t.id
    having bool_and(case when day=d2 then not no_departure
      else not closed and minimum<=n and (day<>d1 or not no_arrival) end);
    if prices is null or array_position(prices,null) is not null then
      raise exception 'Restricción de tarifa' using errcode='P0401'; end if;
    lodging:=lodging+(select sum(v) from unnest(prices) v);
    types:=array_append(types,t.id);
    insert into public.booking_units(id,created_at,property_id,booking_id,unit_id,nightly_prices)
      values(line.id,line.created_at,b.property_id,b.id,target,prices);
  end loop;
  if capacity_sum<b.adults+b.children then raise exception 'Capacidad insuficiente' using errcode='P0402'; end if;
  select coalesce(sum(be.price*be.quantity*case e.kind
      when 'night' then n when 'person' then b.adults+b.children else 1 end),0)
    into extras_total from public.booking_extras be join public.extras e on e.id=be.extra_id
    where be.booking_id=b.id;
  select pet_fee*b.pets*case when pet_per_night then n else 1 end
    into pet_total from public.properties where id=b.property_id;

  select c.code into coupon_code from public.coupons c
    where c.id=b.coupon_id and c.property_id=b.property_id for update;
  select * into strict ahorro from private.descuentos_reserva(
    b.property_id,d1,d2,lodging,types,coupon_code,b.guest_id,b.id);
  next_total:=lodging-ahorro.promo_discount-ahorro.coupon_discount+extras_total+pet_total;
  select coalesce(sum(amount),0) into paid from public.payments
    where booking_id=b.id and status in ('paid','approved');
  if next_total<b.deposit or next_total<paid then
    raise exception 'Importe inferior al cobrado'; end if;
  if b.coupon_id is not null and ahorro.coupon_discount=0 then
    update public.coupons set uses=uses-1 where id=b.coupon_id and uses>0;
  end if;
  update public.bookings set total=next_total,balance=greatest(0,next_total-paid),
    promotion_id=case when ahorro.promo_discount>0 then ahorro.promotion_id end,
    coupon_id=case when ahorro.coupon_discount>0 then b.coupon_id end,
    discount=ahorro.promo_discount+ahorro.coupon_discount
    where id=b.id;
end;
$$;

-- Se conserva la entrada pública de la migración de clientes. Sólo cambia
-- la descripción del movimiento, que compara la versión bloqueada con la final.
create or replace function public.panel_apply(p uuid,cmd jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  op text:=cmd->>'action';
  d1 date:=(cmd->>'start')::date;
  d2 date:=(cmd->>'end')::date;
  u uuid:=(cmd->>'unit')::uuid;
  typ uuid;
  plan uuid;
  val bigint;
  min_stay integer;
  opt jsonb;
  adults integer:=coalesce((cmd->>'adults')::integer,1);
  kids integer:=coalesce((cmd->>'children')::integer,0);
  babies integer:=coalesce((cmd->>'babies')::integer,0);
  pets integer:=coalesce((cmd->>'pets')::integer,0);
  client uuid;
  b public.bookings;
  paid bigint;
  description text;
  manager boolean;
  result uuid;
begin
  perform private.require_calendar(p);
  manager:=private.is_admin() or private.staff(p)='owner';
  if op in ('create','block','rate') then
    if d2-d1 not between 0 and 366 or d1 is null or d2 is null then raise invalid_parameter_value; end if;
    perform 1 from public.properties where id=p for update;
    if op='rate' then
      if not manager then raise insufficient_privilege; end if;
      typ:=(cmd->>'type')::uuid;
      val:=round((cmd->>'price')::numeric*100);
      min_stay:=(cmd->>'min')::integer;
      plan:=private.panel_plan(p);
      if plan is null then
        insert into public.rate_plans(property_id,name) values(p,'Directa') returning id into plan;
      end if;
      insert into public.rates(property_id,rate_plan_id,unit_type_id,day,price,min_nights)
        select p,plan,typ,d1+i,val,min_stay from generate_series(0,d2-d1) i
      on conflict(property_id,rate_plan_id,unit_type_id,day) do update
        set price=excluded.price,min_nights=excluded.min_nights;
      return typ;
    end if;
    select unit_type_id into strict typ from public.units where property_id=p and id=u
      and cleaning_status<>'out_of_service' for update;
    if op='block' then
      insert into public.blocks(property_id,unit_id,check_in,check_out,reason)
        values(p,u,d1,d2,coalesce(nullif(cmd->>'reason',''),'Bloqueo manual')) returning id into result;
      return result;
    end if;
    if nullif(trim(cmd->>'name'),'') is null or (cmd->>'channel') not in ('direct','booking','airbnb')
      then raise invalid_parameter_value; end if;
    select value into opt from jsonb_array_elements(public.quote(p,d1,d2,adults,kids,babies,pets))
      where value#>>'{units,0,typeId}'=typ::text and value#>>'{units,0,quantity}'='1'
        and jsonb_array_length(value->'units')=1 limit 1;
    if opt is null then raise exception 'Sin opción disponible' using errcode='P0401'; end if;
    if nullif(cmd->>'guest_id','') is not null then
      select id into client from public.guests where property_id=p and id=(cmd->>'guest_id')::uuid for key share;
      if not found then raise insufficient_privilege; end if;
    else
      insert into public.guests(property_id,name,email,whatsapp)
        values(p,trim(cmd->>'name'),nullif(cmd->>'email',''),nullif(cmd->>'phone','')) returning id into client;
    end if;
    insert into public.bookings(property_id,code,guest_id,check_in,check_out,status,channel,origin,
      adults,children,babies,pets,notes,total,deposit,balance,promotion_id,discount)
    values(p,upper(left(replace(gen_random_uuid()::text,'-',''),12)),client,d1,d2,'confirmed',
      cmd->>'channel','manual',adults,kids,babies,pets,cmd->>'notes',(opt->>'total')::bigint,
      (opt->>'deposit')::bigint,(opt->>'total')::bigint,(opt#>>'{promotion,id}')::uuid,
      coalesce((opt#>>'{promotion,discount}')::bigint,0)) returning * into b;
    insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices)
      select p,b.id,u,array_agg((v->>'price')::bigint+(opt#>>'{units,0,surchargePerNight}')::bigint order by idx)
      from jsonb_array_elements(opt#>'{units,0,nightly}') with ordinality x(v,idx);
    description:='Reserva manual creada';
  elsif op='unblock' then
    delete from public.blocks where property_id=p and id=(cmd->>'id')::uuid and origin='manual'
      returning id into strict result;
    return result;
  else
    select * into strict b from public.bookings where property_id=p and id=(cmd->>'id')::uuid for update;
    if b.version is distinct from (cmd->>'version')::uuid then
      raise exception 'La reserva cambió' using errcode='P0403'; end if;
    if b.status not in ('pending','confirmed','in_house') and op not in ('notes','whatsapp') then
      raise invalid_parameter_value; end if;
    case op
      when 'move' then
        perform private.reschedule(b,(cmd->>'fromUnit')::uuid,u,d1,d2);
        description:=format('%s · %s a %s · %s → %s',
          case when d2-d1>b.check_out-b.check_in then 'Estadía ampliada'
            when d2-d1<b.check_out-b.check_in then 'Estadía acortada' else 'Reserva movida' end,
          d1,d2,(select name from public.units where id=(cmd->>'fromUnit')::uuid),
          (select name from public.units where id=u));
        select concat_ws(' · ',description,
          case when b.promotion_id is distinct from r.promotion_id then
            case when b.promotion_id is null then 'Promoción aplicada'
                 when r.promotion_id is not null then 'Promoción reemplazada'
                 when pr.kind='long_stay' and d2-d1<(pr.conditions->>'min_nights')::int
                   then 'Promoción quitada: ya no cumple mínimo de noches'
                 else 'Promoción quitada' end end,
          case when b.coupon_id is distinct from r.coupon_id then 'Cupón quitado' end,
          case when b.discount<>r.discount then format('Descuento: $%s → $%s',
            round(b.discount/100.0,2),round(r.discount/100.0,2)) end)
          into description from public.bookings r left join public.promotions pr on pr.id=b.promotion_id
          where r.id=b.id;
      when 'cancel' then
        update public.bookings set status='cancelled' where id=b.id;
        update public.extra_slots s set occupied=s.occupied-e.quantity
          from public.booking_extras e where e.booking_id=b.id and e.slot_id=s.id;
        update public.coupons set uses=uses-1 where id=b.coupon_id and uses>0;
        description:='Reserva cancelada';
      when 'checkin' then
        if b.status<>'confirmed' then raise invalid_parameter_value; end if;
        update public.bookings set status='in_house' where id=b.id;
        description:='Check-in registrado';
      when 'checkout' then
        if b.status<>'in_house' then raise invalid_parameter_value; end if;
        update public.bookings set status='completed' where id=b.id;
        update public.units set cleaning_status='dirty' where id in
          (select unit_id from public.booking_units where booking_id=b.id);
        description:='Check-out registrado';
      when 'payment' then
        if not manager then raise insufficient_privilege; end if;
        if cmd->>'payment' is not null then
          update public.payments set status='paid' where property_id=p and booking_id=b.id
            and id=(cmd->>'payment')::uuid and status='pending' returning amount into strict val;
        else
          val:=round((cmd->>'amount')::numeric*100);
          if cmd->>'method' not in ('cash','transfer','card') then raise invalid_parameter_value; end if;
          insert into public.payments(property_id,booking_id,method,status,amount)
            values(p,b.id,cmd->>'method','paid',val);
        end if;
        select sum(amount) into paid from public.payments where booking_id=b.id and status in ('paid','approved');
        if paid>b.total then raise exception 'Supera el total' using errcode='P0404'; end if;
        update public.bookings set balance=total-paid,
          status=case when status='pending' and paid>=deposit then 'confirmed' else status end
          where id=b.id;
        description:='Pago registrado · $ '||(val::numeric/100)::numeric(20,2)::text;
      when 'balance' then
        if not manager then raise insufficient_privilege; end if;
        update public.bookings set balance=round((cmd->>'amount')::numeric*100) where id=b.id;
        description:='Saldo editado';
      when 'notes' then
        update public.bookings set notes=cmd->>'notes' where id=b.id;
        description:='Notas actualizadas';
      when 'whatsapp' then
        insert into public.message_log(property_id,booking_id,channel,event,recipient,body,status)
          select p,b.id,'whatsapp','manual',whatsapp,cmd->>'body','opened' from public.guests where id=b.guest_id;
        description:='Chat de WhatsApp abierto';
      else raise invalid_parameter_value;
    end case;
  end if;
  insert into public.audit_log(property_id,entity,entity_id,actor_id,action,after_data)
    values(p,'calendar',b.id,auth.uid(),op,jsonb_build_object('description',description));
  return b.id;
end;
$$;

-- El modelo ya exige discount >= 0, total >= 0 y balance between 0 and total.
-- Se comprueba la base de destino antes de habilitar las nuevas reglas.
do $$
declare invalidas bigint;
begin
  lock table public.bookings, public.booking_units in share row exclusive mode;
  select count(*) into invalidas from public.bookings b where b.status<>'cancelled' and (
    b.discount<0 or b.total<0 or b.balance not between 0 and b.total
    or (b.discount<>0 and b.promotion_id is null and b.coupon_id is null)
    or (b.discount>0 and b.discount>coalesce((select sum(v) from public.booking_units u
      cross join lateral unnest(u.nightly_prices) v where u.booking_id=b.id),0)));
  if invalidas>0 then
    raise exception 'Revisá % reservas con importes inválidos antes de aplicar la migración',invalidas;
  end if;
end $$;
alter table public.bookings add constraint descuento_con_origen
  check(status='cancelled' or discount=0 or promotion_id is not null or coupon_id is not null);

-- El alta inserta primero la cabecera y el movimiento repone todas las líneas.
-- Leer la versión final, no los valores intermedios capturados en NEW.
create function private.validar_descuento() returns trigger language plpgsql security definer set search_path='' as $$
declare ids uuid[]; k uuid; monto bigint;
begin
  if tg_table_name='bookings' then ids:=array[new.id];
  elsif tg_op='DELETE' then ids:=array[old.booking_id];
  elsif tg_op='INSERT' then ids:=array[new.booking_id];
  else ids:=array[old.booking_id,new.booking_id]; end if;
  for k in select distinct id from unnest(ids) id order by id loop
    select discount into monto from public.bookings where id=k and status<>'cancelled' for no key update;
    if monto>0 and monto>coalesce((select sum(v) from public.booking_units u
        cross join lateral unnest(u.nightly_prices) v where u.booking_id=k),0) then
      raise exception 'El descuento supera el alojamiento' using errcode='23514',constraint='descuento_alojamiento';
    end if;
  end loop;
  return null;
end $$;
revoke all on function private.validar_descuento() from public,anon,authenticated;
create constraint trigger descuento_cabecera after insert or update of discount,status on public.bookings
  deferrable initially deferred for each row when (new.discount>0)
  execute function private.validar_descuento();
create constraint trigger descuento_unidades after insert or delete or update of booking_id,nightly_prices on public.booking_units
  deferrable initially deferred for each row execute function private.validar_descuento();

-- La vista respeta RLS de las tablas y exige además el rol de plataforma.
create view public.auditoria_reservas with (security_invoker=true, security_barrier=true) as
with reservas as materialized (
  select b.id,b.property_id,b.code,b.status,b.check_in,b.check_out,b.discount,b.promotion_id,
    b.coupon_id,b.total,b.balance,b.deposit,b.origin
  from public.bookings b where (select private.is_admin()) and b.status not in ('cancelled','expired','in_payment')
), importes as (
  select b.*,pr.kind,pr.conditions,alojamiento,coalesce(pagado,0) as cobrado
  from reservas b left join public.promotions pr on pr.id=b.promotion_id
  left join lateral (select sum(v) as alojamiento from public.booking_units u
     cross join lateral unnest(u.nightly_prices) v where u.booking_id=b.id) u on true
  left join lateral (select sum(amount) as pagado from public.payments
     where booking_id=b.id and status in ('paid','approved')) p on true
)
select r.property_id,r.code as codigo,r.status as estado,problema.descripcion,
  (select p.name from public.properties p where p.id=r.property_id) as alojamiento
from importes r cross join lateral (values
  ('Promoción sin mínimo de noches',r.kind='long_stay' and r.check_out-r.check_in<(r.conditions->>'min_nights')::int),
  ('Descuento sin promoción ni cupón',r.discount>0 and r.promotion_id is null and r.coupon_id is null),
  ('Total inferior al alojamiento menos descuento',r.total<r.alojamiento-r.discount),
  ('Saldo inconsistente con pagos',r.balance<>r.total-r.cobrado and not (
    -- El checkout muestra el saldo tras la seña mientras espera su verificación.
    r.status='pending' and coalesce(r.origin,'') in ('transfer','whatsapp')
    and r.cobrado=0 and r.balance=r.total-r.deposit)),
  ('Reserva sin unidades',r.alojamiento is null),
  ('Unidad con reservas superpuestas',r.status in ('pending','confirmed','in_house') and exists(
    select from public.booking_units a join public.booking_units b on a.unit_id=b.unit_id
    where a.booking_id=r.id and b.booking_id<>r.id and b.status in ('pending','confirmed','in_house')
      and daterange(a.check_in,a.check_out,'[)') && daterange(b.check_in,b.check_out,'[)')))
) problema(descripcion,detectado) where problema.detectado;
revoke all on public.auditoria_reservas from public,anon,authenticated;
grant select on public.auditoria_reservas to authenticated;
