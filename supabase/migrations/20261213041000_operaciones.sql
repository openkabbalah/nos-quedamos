-- Las fechas de booking_units son una FK con ON UPDATE CASCADE y la cantidad
-- de precios debe coincidir siempre con las noches. Reponer las asignaciones en
-- una transacción evita estados intermedios y conserva sus identificadores.
create function private.reschedule(b public.bookings,src uuid,dst uuid,d1 date,d2 date)
returns void language plpgsql set search_path='' as $$
declare
  lines public.booking_units[];
  line public.booking_units;
  t public.unit_types;
  prices bigint[];
  capacity_sum integer:=0;
  delta bigint:=0;
  old_n integer:=b.check_out-b.check_in;
  n integer:=d2-d1;
  nightly_extras bigint;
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
    delta:=delta+(select sum(v) from unnest(prices) v)
                -(select sum(v) from unnest(line.nightly_prices) v);
    insert into public.booking_units(id,created_at,property_id,booking_id,unit_id,nightly_prices)
      values(line.id,line.created_at,b.property_id,b.id,target,prices);
  end loop;
  if capacity_sum<b.adults+b.children then raise exception 'Capacidad insuficiente' using errcode='P0402'; end if;
  select coalesce(sum(be.price*be.quantity),0) into nightly_extras
    from public.booking_extras be join public.extras e on e.id=be.extra_id
    where be.booking_id=b.id and e.kind='night';
  if b.pets>0 then
    select nightly_extras + case when pet_per_night then b.pets*pet_fee else 0 end
      into nightly_extras from public.properties where id=b.property_id;
  end if;
  next_total:=b.total+delta+(n-old_n)*nightly_extras;
  if next_total<b.deposit or next_total<(select coalesce(sum(amount),0) from public.payments
      where booking_id=b.id and status in ('paid','approved')) then
    raise exception 'Importe inferior al cobrado'; end if;
  update public.bookings set total=next_total,balance=greatest(0,b.balance+next_total-b.total)
    where id=b.id;
end;
$$;

create function public.panel_apply(p uuid,cmd jsonb) returns uuid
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
    insert into public.guests(property_id,name,email,whatsapp)
      values(p,trim(cmd->>'name'),nullif(cmd->>'email',''),nullif(cmd->>'phone','')) returning id into client;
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
revoke execute on function private.reschedule(public.bookings,uuid,uuid,date,date),
  public.panel_apply(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.panel_apply(uuid,jsonb) to authenticated;
