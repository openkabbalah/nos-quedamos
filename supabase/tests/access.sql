begin;
insert into auth.users(id) values
  ('20000000-0000-4000-8000-000000000001'), ('20000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000003'), ('20000000-0000-4000-8000-000000000004');

insert into public.properties(id, organization_id, name, slug)
  select '30000000-0000-4000-8000-000000000001', organization_id, 'Otra sede', 'otra-sede'
  from public.properties where slug = 'alma-calma';
insert into public.members(property_id, user_id, role) values
  ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','owner'),
  ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','owner'),
  ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000003','reception'),
  ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000004','housekeeping');

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare
  p constant uuid := '10000000-0000-4000-8000-000000000001';
  u uuid;
  first_id uuid;
  second_id uuid;
  d date := (now() at time zone 'America/Argentina/Cordoba')::date;
begin
  select id into strict u from public.units where name = 'B1' and property_id = p;
  insert into public.guests(property_id,name) values(p,'Huésped de prueba');
  insert into public.bookings(property_id,code,status,check_in,check_out,total,deposit,balance)
    values (p,'A','confirmed',d,d+2,20000,4000,16000) returning id into first_id;
  insert into public.bookings(property_id,code,check_in,check_out,total,deposit,balance)
    values (p,'B',d+1,d+3,20000,4000,16000) returning id into second_id;

  insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices)
    values(p,first_id,u,'{10000,10000}');
  begin
    insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices)
      values(p,second_id,u,'{10000,10000}');
    raise exception 'Se aceptaron reservas solapadas';
  exception when exclusion_violation then null; end;

  begin
    insert into public.blocks(property_id,unit_id,check_in,check_out) values(p,u,d,d+1);
    raise exception 'Se aceptó un bloqueo sobre una reserva';
  exception when exclusion_violation then null; end;
  insert into public.blocks(property_id,unit_id,check_in,check_out) values(p,u,d+2,d+3);
  begin
    update public.bookings set check_in=d+1,check_out=d+3 where id=first_id;
    raise exception 'Se movió una reserva sobre un bloqueo';
  exception when exclusion_violation then null; end;
  begin
    insert into public.holds(property_id,unit_id,check_in,check_out,expires_at)
      values(p,u,d+2,d+3,now()+interval '15 min');
    raise exception 'Se aceptó un hold sobre un bloqueo';
  exception when exclusion_violation then null; end;
  delete from public.blocks where unit_id=u;
  update public.bookings set status='cancelled' where id=first_id;
  insert into public.holds(property_id,unit_id,check_in,check_out,expires_at)
    values(p,u,d+1,d+3,now()+interval '15 min');
  begin
    insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices)
      values(p,second_id,u,'{10000,10000}');
    raise exception 'Se aceptó una reserva sobre un hold vigente';
  exception when exclusion_violation then null; end;
  update public.holds set expires_at = now()-interval '1 minute' where unit_id=u;
  insert into public.booking_units(property_id,booking_id,unit_id,nightly_prices)
    values(p,second_id,u,'{10000,10000}');
  update public.bookings set status='confirmed',check_in=d,check_out=d+2 where id=second_id;
  if not exists (select from public.audit_log where actor_id=auth.uid() and entity_id=second_id and action='UPDATE')
    then raise exception 'Falta auditoría'; end if;
end;
$$;

set local role authenticated;
do $$
begin
  perform public.panel_guia('calendario');
  if public.panel_guia('calendario')<>'["calendario"]'::jsonb then raise exception 'Paso duplicado'; end if;
  if (select count(*) from public.bookings) <> 2 then raise exception 'Reservas propias invisibles'; end if;
  begin
    update public.booking_units set nightly_prices='{1,1}';
    raise exception 'Se reemplazaron precios congelados';
  exception when insufficient_privilege then null; end;
  update public.bookings set notes='Revisada' where code='B';
  if not found then raise exception 'El dueño no puede editar'; end if;
end;
$$;

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000002","user_metadata":{"role":"superadmin"}}';
do $$
declare
  t text;
  leaked boolean;
begin
  if exists(select from public.panel_tour) or public.panel_guia('')<>'[]'::jsonb then
    raise exception 'Progreso de otra cuenta visible';
  end if;
  if public.panel_arranque('10000000-0000-4000-8000-000000000001') is not null then
    raise exception 'Checklist de otra propiedad visible';
  end if;
  -- Estas dos tablas tienen RLS por usuario.
  for t in select tablename from pg_tables where schemaname='public' and tablename not in ('push_subscriptions','panel_tour')
  loop
    -- Referidos y avisos independientes solo admiten acceso por RPC, incluso para titulares.
    if t in ('ambassadors','referral_codes','referrals','referral_ledger','ambassador_leads',
             'free_listings','free_limits','free_clicks','availability_watches','offers','offer_dates') then
      if has_table_privilege('authenticated', 'public.'||t, 'select,insert,update,delete')
         or has_table_privilege('anon', 'public.'||t, 'select,insert,update,delete')
         or not row_security_active(('public.'||t)::regclass) then
        raise exception 'Acceso directo a %', t;
      end if;
      continue;
    end if;
    execute format('select exists(select from public.%I where property_id=$1)',t)
      into leaked using '10000000-0000-4000-8000-000000000001'::uuid;
    if leaked then raise exception 'Fuga en %', t; end if;
  end loop;
  if (select count(*) from public.properties) <> 1 then raise exception 'Sede propia invisible'; end if;
  if exists(select from public.cleaning_board('10000000-0000-4000-8000-000000000001'))
    then raise exception 'Fuga por RPC'; end if;
  begin
    insert into public.guests(property_id,name) values ('10000000-0000-4000-8000-000000000001','Error');
    raise exception 'Escritura entre sedes';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.units(property_id,unit_type_id,name)
      values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','Error');
    raise exception 'Se permitió una referencia cruzada';
  exception when foreign_key_violation then null; end;
end;
$$;

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000003"}';
do $$
begin
  if not exists(select from public.guests) or exists(select from public.properties)
    or exists(select from public.audit_log) then raise exception 'Permisos de recepción'; end if;
  update public.members set role='owner' where user_id=auth.uid();
  if found then raise exception 'Escalada de rol'; end if;
  begin
    update public.bookings set total=50000 where code='B';
    raise exception 'Recepción cambió el precio';
  exception when insufficient_privilege then null; end;
end;
$$;

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000004"}';
do $$
declare p uuid := '10000000-0000-4000-8000-000000000001'; u uuid;
begin
  if exists(select from public.guests) or exists(select from public.bookings)
    then raise exception 'Limpieza accedió a datos personales'; end if;
  select unit_id into strict u from public.cleaning_board(p) where name='B1' and arrival;
  perform public.set_cleaning(p,u,'dirty','Revisar');
  if not exists(select from public.cleaning_board(p) where unit_id=u and status='dirty')
    then raise exception 'Limpieza no pudo actualizar'; end if;
end;
$$;

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000002","app_metadata":{"role":"superadmin"}}';
do $$
begin
  if (select count(*) from public.properties) <> 2 then raise exception 'Claim de superadmin'; end if;
end;
$$;
rollback;

-- Cada persona ve solo sus propios dispositivos.
reset role;
insert into public.push_subscriptions(user_id,endpoint,p256dh,auth)
  select id,'https://push.example/'||id,'k','a' from auth.users limit 2;
set local role authenticated;
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000002"}';
do $$ begin
  if exists(select from public.push_subscriptions where user_id<>'20000000-0000-4000-8000-000000000002')
    then raise exception 'Fuga de dispositivos'; end if;
end $$;
reset role;
-- push_targets devuelve solo los dispositivos de ese correo.
do $$ begin
  if (select count(*) from public.push_targets((select email from auth.users order by id limit 1)))
     > (select count(*) from public.push_subscriptions s join auth.users u on u.id=s.user_id
        where u.email=(select email from auth.users order by id limit 1))
    then raise exception 'push_targets devuelve de más'; end if;
end $$;
