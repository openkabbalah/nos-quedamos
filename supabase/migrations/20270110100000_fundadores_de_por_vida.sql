-- Fundadores: 30 % de descuento de por vida (antes, precio fijo por 12 meses).
create or replace function private.plan_price(founder boolean,pro boolean) returns bigint
language sql immutable set search_path='' as $$
  select case when pro then case when founder then 5530000 else 7900000 end
              else case when founder then 3430000 else 4900000 end end
$$;

-- El beneficio no vence: cualquier alta o extensión deja founder_until sin fecha práctica.
create or replace function private.founder_forever() returns trigger language plpgsql set search_path='' as $$
begin
  if new.founder_number is not null then new.founder_until:='2999-12-31 12:00:00+00'; end if;
  return new;
end $$;
drop trigger if exists founder_forever on public.organizations;
create trigger founder_forever before insert or update on public.organizations
  for each row execute function private.founder_forever();

-- Fundadores actuales.
update public.organizations
   set monthly=private.plan_price(true,channel_addon)
 where founder_number is not null and subscription_id is null;
