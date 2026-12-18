-- Una consulta puede venir de WhatsApp antes de que exista un alojamiento.
alter table public.properties add constraint ruta_eliminar_datos check (slug <> 'eliminar-datos');
create table public.solicitudes_baja (
 id uuid primary key default gen_random_uuid(),
 property_id uuid references public.properties on delete set null,
 created_at timestamptz not null default now(),
 email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 avisada_at timestamptz,
 resuelta_at timestamptz
);
alter table public.solicitudes_baja enable row level security;
revoke all on public.solicitudes_baja from public,anon,authenticated;
grant select,update(resuelta_at),delete on public.solicitudes_baja to authenticated;
grant select,insert,update on public.solicitudes_baja to service_role;
create policy solo_superadmin on public.solicitudes_baja to authenticated
 using ((select private.is_admin())) with check ((select private.is_admin()));
create unique index baja_pendiente on public.solicitudes_baja(lower(email)) where resuelta_at is null;
create index baja_fecha on public.solicitudes_baja(created_at);

-- Sólo el servidor recibe el identificador. La respuesta pública no indica si existe la cuenta.
create function public.solicitar_baja(correo text) returns uuid language plpgsql set search_path='' as $$
declare solicitud uuid;
begin
 perform pg_advisory_xact_lock(22122026);
 if (select count(*) from public.solicitudes_baja where created_at>now()-interval '1 hour')>=60 then
   raise exception 'Límite de solicitudes';
 end if;
 insert into public.solicitudes_baja(email) values(lower(trim(correo)))
 on conflict do nothing returning id into solicitud;
 return solicitud;
end $$;
revoke all on function public.solicitar_baja(text) from public,anon,authenticated;
grant execute on function public.solicitar_baja(text) to service_role;
