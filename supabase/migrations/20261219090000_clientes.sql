-- Directorio independiente de las ventas. La lista se limita al alojamiento de la sesión.
create function public.panel_guests(p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_calendar(p);
  return (select coalesce(jsonb_agg(jsonb_build_object('guest',id,'name',name,'email',email,
    'phone',whatsapp,'dni',dni,'notes',notes,'preferences',preferences) order by name,id),'[]')
    from public.guests where property_id=p);
end $$;

-- Misma clave que en lib/guests.ts, también para contactos previos sin normalizar.
create function private.guest_phone(value text) returns text language plpgsql immutable set search_path='' as $$
declare n text:=regexp_replace(value,'[^0-9]','','g');
begin
  if n is null or n='' then return null; end if;
  if n like '00%' then n:=substr(n,3); end if;
  if (trim(value) like '+%' or trim(value) like '00%') and n not like '54%' then return n; end if;
  if n like '54%' and length(n)>=12 then n:=substr(n,3); end if;
  if n like '0%' then n:=substr(n,2); end if;
  if length(n)=11 and n like '9%' then n:=substr(n,2); end if;
  if length(n)=12 then n:=regexp_replace(n,'^([0-9]{2,4})15([0-9]+)$','\1\2'); end if;
  if length(n)=10 then return '549'||n; end if;
  return regexp_replace(value,'[^0-9]','','g');
end $$;

-- Una transacción por confirmación. El bloqueo evita carreras entre altas y reservas manuales.
create function public.save_guests(p uuid, entries jsonb, editing uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  entry jsonb; original public.guests; contact uuid; conflict_id uuid;
  full_name text; mail text; phone text; doc text; memo text; prefs text;
  -- No reconstruir todo el directorio JSON por cada fila del lote.
  emails text[]:='{}'; phones text[]:='{}'; docs text[]:='{}'; ids uuid[]:='{}';
  known jsonb; issues jsonb:='[]'; saved int:=0; n int:=0;
begin
  if coalesce(private.staff(p) in ('owner','reception'),false)=false then raise insufficient_privilege; end if;
  if jsonb_typeof(entries) is distinct from 'array' or jsonb_array_length(entries) not between 1 and 2000
    or (editing is not null and jsonb_array_length(entries)<>1) then raise invalid_parameter_value; end if;
  perform 1 from public.properties where id=p for update;
  if editing is not null then
    select * into original from public.guests where property_id=p and id=editing for update;
    if not found then raise insufficient_privilege; end if;
  end if;
  select coalesce(jsonb_object_agg(k,id),'{}') into known from public.guests g
    cross join lateral unnest(array['e'||nullif(lower(trim(g.email)),''),
      'w'||private.guest_phone(g.whatsapp),'d'||nullif(regexp_replace(g.dni,'[^0-9]','','g'),'')]) keys(k)
    where g.property_id=p and g.id is distinct from editing and k is not null;
  for entry in select value from jsonb_array_elements(entries) loop
    if entry ?| array['guest_id','guest','id','property_id'] then raise invalid_parameter_value; end if;
    n:=n+1;
    full_name:=trim(entry->>'name');
    mail:=nullif(lower(trim(entry->>'email')),'');
    phone:=nullif(trim(entry->>'phone'),'');
    doc:=nullif(trim(entry->>'dni'),'');
    memo:=nullif(trim(entry->>'notes'),'');
    prefs:=nullif(trim(entry->>'preferences'),'');
    if coalesce(full_name,'')!~'[^[:space:]]' or length(full_name)>100 or length(mail)>254
      or mail !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      or phone !~ '^[0-9]{8,15}$' or doc !~ '^[0-9]{7,8}$'
      or length(memo)>2000 or length(prefs)>2000 then raise invalid_parameter_value; end if;
    phone:=private.guest_phone(phone);
    conflict_id:=coalesce(
      case when mail is distinct from lower(trim(original.email)) then known->>('e'||mail) end,
      case when phone is distinct from private.guest_phone(original.whatsapp) then known->>('w'||phone) end,
      case when doc is distinct from regexp_replace(original.dni,'[^0-9]','','g') then known->>('d'||doc) end
    )::uuid;
    if conflict_id is null and saved>0 then
      conflict_id:=ids[coalesce(case when mail is not null then array_position(emails,mail) end,
        case when phone is not null then array_position(phones,phone) end,
        case when doc is not null then array_position(docs,doc) end)];
    end if;
    if conflict_id is not null then
      issues:=issues||jsonb_build_object('index',n-1,'guest',conflict_id);
      continue;
    end if;
    if editing is null then
      insert into public.guests(property_id,name,email,whatsapp,dni,notes,preferences)
        values(p,full_name,mail,phone,doc,memo,prefs) returning id into contact;
      emails:=array_append(emails,mail); phones:=array_append(phones,phone);
      docs:=array_append(docs,doc); ids:=array_append(ids,contact);
    else
      update public.guests set name=full_name,email=mail,whatsapp=phone,dni=doc,notes=memo,preferences=prefs
        where property_id=p and id=editing returning id into strict contact;
    end if;
    saved:=saved+1;
    insert into public.audit_log(property_id,actor_id,entity,entity_id,action)
      values(p,auth.uid(),'guests',contact,case when editing is null then 'create' else 'update' end);
  end loop;
  return jsonb_build_object('saved',saved,'duplicates',issues);
end $$;
revoke execute on function private.guest_phone(text) from public,anon,authenticated;
revoke execute on function public.panel_guests(uuid),public.save_guests(uuid,jsonb,uuid) from public,anon;
grant execute on function public.panel_guests(uuid),public.save_guests(uuid,jsonb,uuid) to authenticated;

-- Se conserva el cálculo, la disponibilidad y la auditoría de panel_apply.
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
