-- Correos de acompañamiento de la prueba. Salen por la cola de mail existente.
create table private.trial_mail(
  property_id uuid primary key references public.properties(id) on delete cascade,
  started date not null,
  stopped boolean not null default false
);

-- Solo las pruebas que empiezan de ahora en más.
create function private.enroll_trial_mail() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.subscription_status='trial' and new.expires_at is not null and old.expires_at is null then
    insert into private.trial_mail(property_id,started) values(new.property_id,private.dia_cordoba()) on conflict do nothing;
  end if;
  return null;
end $$;
create trigger enroll_trial_mail after update on public.organizations
  for each row execute function private.enroll_trial_mail();

create function private.trial_mails() returns void language plpgsql security definer set search_path='' as $$
declare
  today date := private.dia_cordoba();
  r record; d int; vence date; after int; key text; subject text; body text;
  panel constant text := E'\n{app}/panel';
  wa constant text := E'\nSi necesitás ayuda, escribinos por WhatsApp: https://wa.me/5493534139487';
  baja constant text := E'\nSi no querés recibir más estos correos, avisanos BAJA por WhatsApp.';
begin
  for r in
    select t.property_id, t.started, u.email, o.founder_number,
           (o.expires_at at time zone 'America/Argentina/Cordoba')::date as vence,
           private.pesos(o.monthly) as monthly
      from private.trial_mail t
      join public.properties p on p.id=t.property_id and p.status='active'
      join public.organizations o on o.property_id=p.id and o.subscription_id is null and o.expires_at is not null
      join public.members m on m.property_id=p.id and m.role='owner'
      join auth.users u on u.id=m.user_id and nullif(trim(u.email),'') is not null
     where not t.stopped
  loop
    d := today-r.started; vence := r.vence; after := today-vence; key := null;
    if after=1 then
      key:='vencida'; subject:='Tu prueba terminó';
      body:='Tu prueba gratis terminó. Para seguir recibiendo reservas elegí un plan y activá el abono.'||panel;
    elsif after>1 and after<=91 and (after-1)%15=0 then
      key:='sigue'||after; subject:='¿Seguís contestando todo a mano?';
      body:='Cada consulta sin respuesta se enfría y el huésped sigue buscando. Tu motor de reservas quedó configurado: podés retomarlo cuando quieras.'||panel||baja;
    elsif after=-2 then
      key:='porvencer'; subject:='Tu prueba termina en 2 días';
      body:='Tu prueba termina el '||to_char(vence,'DD/MM')||'. Para no cortar tus reservas, elegí un plan desde el panel.'||panel;
    elsif after<-2 and d=0 then
      key:='d0'; subject:='Tu prueba ya empezó';
      body:='¡Hola! Ya tenés tu motor de reservas. Primer paso: revisá fotos, unidades y precios.'||panel;
    elsif after<-2 and d=2 then
      key:='d2'; subject:='Dejá listos tus precios';
      body:='Con los precios y las fechas al día, tu huésped puede reservar sin preguntarte. Revisalos en el panel.'||panel;
    elsif after<-2 and d=5 then
      key:='d5'; subject:='Compartí tu link';
      body:='Pegá tu link de reservas en la respuesta automática de WhatsApp y en la bio de Instagram. Así empieza a trabajar por vos.'||panel;
    elsif after<-2 and d=10 then
      key:='d10'; subject:='¿Cuánto tiempo te está ahorrando?';
      body:='Pensá cuántas veces respondiste precio y fechas esta semana. Tu link puede contestar eso por vos.'||
        case when r.founder_number is not null then ' Como fundador tenés 30% de descuento de por vida: '||r.monthly||' por mes.' else '' end||panel;
    end if;
    if key is not null then
      insert into public.message_log(property_id,event,channel,recipient,sender,body,status,delivery_key)
      values(r.property_id,subject,'email',r.email,'Nos Quedamos',body||wa,'queued',
             'prueba/'||r.property_id||'/'||key||'/'||lower(r.email))
      on conflict(delivery_key) do nothing;
    end if;
  end loop;
end $$;
revoke execute on function private.enroll_trial_mail(),private.trial_mails() from public,anon,authenticated;
revoke all on private.trial_mail from public,anon,authenticated;

do $$
begin
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('trial-mails','20 13,18 * * *','select private.trial_mails()');
  end if;
end $$;
