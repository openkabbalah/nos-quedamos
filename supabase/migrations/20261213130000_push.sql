-- Notificaciones push del panel: cada dispositivo del equipo guarda su suscripción.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100)
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
create policy own_select on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());
create policy own_insert on public.push_subscriptions for insert to authenticated
  with check (user_id = auth.uid());
create policy own_delete on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

-- Dispositivos de la persona que recibe un aviso por mail (solo cuentas del equipo).
create function public.push_targets(email text) returns setof public.push_subscriptions
language sql stable security definer set search_path = '' as $$
  select s.* from public.push_subscriptions s join auth.users u on u.id = s.user_id
  where lower(u.email) = lower($1)
$$;
revoke execute on function public.push_targets(text) from public, anon, authenticated;
grant execute on function public.push_targets(text) to service_role;
