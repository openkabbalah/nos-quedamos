-- La ficha lee el historial. Solo las funciones del servidor pueden poner mails en cola.
revoke insert,update,delete on public.message_log from authenticated;
alter table public.message_log
  add column delivery_key text unique,
  add column attempts int not null default 0,
  add column retry_at timestamptz default now(),
  add column sender text,
  add column provider_id text;
create index mail_pending on public.message_log(retry_at) where status in ('queued','sending');

create function private.templates(p uuid) returns void language sql set search_path='' as $$
  insert into public.message_templates(property_id,channel,event,body)
  select p,* from (values
    ('email','Reserva recibida','Recibimos la reserva {codigo} de {nombre} en {alojamiento}, del {fecha_ingreso} al {fecha_salida}. Total {total}, seña {sena}. {transferencia}'),
    ('email','Confirmación','¡Gracias, {nombre}! Confirmamos tu reserva {codigo} en {alojamiento}. Ingreso {fecha_ingreso} a las {hora_ingreso}, salida {fecha_salida} a las {hora_salida}. Total {total}. Saldo {saldo}. Cómo llegar: {ubicacion}. {politicas}'),
    ('email','Recordatorio','Hola {nombre}, faltan 3 días para tu llegada a {alojamiento}. Te esperamos a las {hora_ingreso}. Consultanos por el check-in y los extras en {whatsapp}.'),
    ('email','Llegada','¡Te esperamos hoy a las {hora_ingreso}, {nombre}! Estamos en {ubicacion}. Escribinos al {whatsapp}.'),
    ('email','Reseña','Gracias por elegir {alojamiento}, {nombre}. ¿Nos dejás tu reseña respondiendo este correo?'),
    ('email','Cancelación','Se canceló la reserva {codigo} de {nombre}, del {fecha_ingreso} al {fecha_salida}. Política de devolución: {politicas}'),
    ('email','Transferencia declarada','{nombre} declaró la seña de {sena} para {codigo}. Verificá el ingreso en tu cuenta antes de confirmar.'),
    ('email','Devolución pendiente','Mercado Pago acreditó un pago que no pudimos aplicar a {codigo}. Revisá la operación y gestioná la devolución.'),
    ('whatsapp','Confirmación','¡Hola {nombre}! Confirmamos tu reserva {codigo} en {alojamiento} del {fecha_ingreso} al {fecha_salida}.'),
    ('whatsapp','Datos bancarios','Hola {nombre}, transferí la seña de {sena} a {banco}.'),
    ('whatsapp','Cómo llegar','Hola {nombre}, te esperamos en {ubicacion}.'),
    ('whatsapp','Check-in','Hola {nombre}, recordá que ingresás el {fecha_ingreso} a las {hora_ingreso}.'),
    ('whatsapp','Saldo pendiente','Hola {nombre}, el saldo de tu reserva {codigo} es {saldo}.'),
    ('whatsapp','Reseña','¡Gracias por visitarnos, {nombre}! ¿Nos contás cómo fue tu estadía?')
  ) t(channel,event,body) on conflict do nothing
$$;
select private.templates(id) from public.properties;
create function private.init_templates() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform private.templates(new.id);
  return null;
end $$;
create trigger init_templates after insert on public.properties for each row execute function private.init_templates();

create function private.pesos(c bigint) returns text language sql immutable set search_path='' as $$
  select '$ '||replace(to_char(c/100,'FM999,999,999,999,999,990'),',','.')||
    case when c%100=0 then '' else ','||lpad((c%100)::text,2,'0') end
$$;
create function private.variables(b public.bookings) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('nombre',g.name,'alojamiento',p.name,'codigo',b.code,
    'fecha_ingreso',to_char(b.check_in,'DD/MM/YYYY'),'fecha_salida',to_char(b.check_out,'DD/MM/YYYY'),
    'hora_ingreso',to_char(p.check_in,'HH24:MI'),'hora_salida',to_char(p.check_out,'HH24:MI'),
    'total',private.pesos(b.total),'sena',private.pesos(b.deposit),'saldo',private.pesos(b.balance),
    'ubicacion',p.location,'whatsapp',p.whatsapp,'politicas',p.policies,
    'banco',bank,'transferencia',case when b.origin='transfer' then bank else '' end)
  from public.properties p left join public.guests g on g.id=b.guest_id
  cross join lateral (select concat_ws(' · ','Alias '||(p.bank_details->>'alias'),'CBU '||(p.bank_details->>'cbu')) bank) x
  where p.id=b.property_id
$$;
-- Una pasada: un nombre que contenga llaves nunca se interpreta como otra variable.
create function private.render(body text, vars jsonb) returns text language sql immutable set search_path='' as $$
  select coalesce(string_agg(case when vars ? m[2] then coalesce(vars->>m[2],'') else m[1] end,'' order by n),'')
  from regexp_matches(body,'([{]([a-z_]+)[}]|[^{]+|[{])','g') with ordinality t(m,n)
$$;

alter function public.panel_detail(uuid,uuid) rename to panel_detail_base;
revoke execute on function public.panel_detail_base(uuid,uuid) from authenticated;
create function public.panel_detail(p uuid,booking uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.panel_detail_base(p,booking) || jsonb_build_object('variables',private.variables(b))
  from public.bookings b where b.property_id=p and b.id=booking
$$;
revoke execute on function public.panel_detail(uuid,uuid) from public,anon;
grant execute on function public.panel_detail(uuid,uuid) to authenticated;

create function private.enqueue(b public.bookings,ev text,audience text default 'guest',suffix text default '')
returns void language sql set search_path='' as $$
  insert into public.message_log(property_id,booking_id,event,channel,recipient,sender,body,status,delivery_key)
  select b.property_id,b.id,ev,'email',addr,p.name,private.render(t.body,private.variables(b)) ||
    case when ev='Devolución pendiente' then ' Operación '||suffix||'.' else '' end,'queued',
    concat_ws('/',b.id,ev,lower(addr),suffix)
  from public.properties p join public.message_templates t on t.property_id=p.id
  cross join (
    select email as addr from public.guests where id=b.guest_id and audience in ('guest','both')
    union
    select u.email from public.members m join auth.users u on u.id=m.user_id
      where m.property_id=b.property_id and m.role='owner' and audience in ('owner','both')
  ) recipients
  where p.id=b.property_id and t.channel='email' and t.event=ev and nullif(addr,'') is not null
  on conflict(delivery_key) do nothing
$$;
create function private.notify_booking() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.status=new.status then return null; end if;
  if new.status='pending' then
    perform private.enqueue(new,'Reserva recibida','both');
    if new.origin='transfer' then perform private.enqueue(new,'Transferencia declarada','owner'); end if;
  elsif new.status='confirmed' then
    if tg_op='INSERT' or old.status in ('in_payment','expired') then
      perform private.enqueue(new,'Reserva recibida','owner');
    end if;
    perform private.enqueue(new,'Confirmación');
  elsif new.status='cancelled' then
    perform private.enqueue(new,'Cancelación','both');
  end if;
  return null;
end $$;
create trigger booking_mail after insert or update of status on public.bookings
  for each row execute function private.notify_booking();

create function private.reminders() returns void language plpgsql security definer set search_path='' as $$
declare
  today date := (now() at time zone 'America/Argentina/Cordoba')::date;
  b public.bookings;
begin
  for b in select * from public.bookings where
    (status='confirmed' and check_in in (today,today+3))
    or (status in ('confirmed','completed') and check_out=today-1)
  loop
    perform private.enqueue(b,case when b.check_out=today-1 then 'Reseña'
      when b.check_in=today then 'Llegada' else 'Recordatorio' end,'guest',today::text);
  end loop;
end $$;

create function public.claim_mail() returns setof public.message_log
language sql security definer set search_path='' as $$
  update public.message_log set status='sending',attempts=attempts+1,retry_at=now()+interval '3 minutes'
  where id in (select id from public.message_log where channel='email' and status in ('queued','sending')
    and retry_at<=now() order by retry_at limit 10 for update skip locked)
  returning *
$$;
revoke execute on function public.claim_mail() from public,anon,authenticated;
grant execute on function public.claim_mail() to service_role;
revoke execute on function private.templates(uuid),private.init_templates(),private.variables(public.bookings),
  private.render(text,jsonb),private.pesos(bigint),private.enqueue(public.bookings,text,text,text),
  private.notify_booking(),private.reminders() from public,anon,authenticated;

do $$
begin
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('booking-reminders','0 12 * * *','select private.reminders()');
    create extension if not exists pg_net;
    perform cron.schedule('deliver-mail','* * * * *',$job$
      select net.http_post(url:=url.decrypted_secret,headers:=jsonb_build_object(
        'content-type','application/json','x-internal',secret.decrypted_secret),
        body:='{"action":"mail"}'::jsonb,timeout_milliseconds:=30000)
      from vault.decrypted_secrets url,vault.decrypted_secrets secret
      where url.name='payments_edge_url' and secret.name='payments_internal'
        and exists(select from public.message_log where status in ('queued','sending') and retry_at<=now())
    $job$);
  end if;
end $$;
