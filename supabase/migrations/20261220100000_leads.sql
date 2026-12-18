create table public.leads (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 nombre_contacto text, nombre_alojamiento text, localidad text,
 whatsapp text not null unique check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
 email text, cantidad_unidades int check (cantidad_unidades>0), usa_booking_airbnb text,
 origen text not null default 'manual' check (origen in ('anuncio','bot','manual','referido')),
 codigo_referido text,
 etapa text not null default 'nuevo' check (etapa in ('nuevo','calificado','prueba_activa','por_vencer','cliente','perdido')),
 motivo_perdida text, trial_inicio date, trial_fin date,
 property_id uuid references public.properties on delete set null,
 notas text, ultimo_contacto timestamptz, proximo_seguimiento date,
 bot_activo boolean not null default true,
 check (etapa <> 'perdido' or nullif(trim(motivo_perdida),'') is not null),
 check (etapa not in ('prueba_activa','por_vencer') or (trial_inicio is not null and trial_fin is not null and trial_fin>=trial_inicio))
);
create table public.lead_mensajes (
 id uuid primary key default gen_random_uuid(),
 lead_id uuid not null references public.leads on delete cascade,
 property_id uuid references public.properties on delete set null,
 created_at timestamptz not null default now(),
 direccion text not null check (direccion in ('in','out')),
 autor text not null check (autor in ('lead','bot','fer')),
 texto text not null, wamid text unique,
 check ((direccion='in')=(autor='lead'))
);
create table public.lead_eventos (
 id uuid primary key default gen_random_uuid(),
 lead_id uuid not null references public.leads on delete cascade,
 property_id uuid references public.properties on delete set null,
 created_at timestamptz not null default now(),
 tipo text not null, detalle jsonb not null default '{}'
);
create index lead_historial on public.lead_mensajes(lead_id,created_at);
create index lead_timeline on public.lead_eventos(lead_id,created_at);
create index lead_vencimientos on public.leads(trial_fin) where etapa='prueba_activa';

alter table public.leads enable row level security;
alter table public.lead_mensajes enable row level security;
alter table public.lead_eventos enable row level security;
revoke all on public.leads,public.lead_mensajes,public.lead_eventos from public,anon,authenticated;
grant select,insert,update on public.leads to authenticated;
grant select,insert on public.lead_mensajes to authenticated;
grant select on public.lead_eventos to authenticated;
create policy solo_admin on public.leads to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy solo_admin on public.lead_mensajes to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy solo_admin on public.lead_eventos for select to authenticated using ((select private.is_admin()));

create function private.lead_cambio() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_when='BEFORE' then
   new.updated_at:=now();
   if new.etapa<>'perdido' then new.motivo_perdida:=null; end if;
 elsif tg_op='INSERT' then
   insert into public.lead_eventos(lead_id,tipo,detalle) values(new.id,'alta',jsonb_build_object('origen',new.origen));
 else
   if new.etapa<>old.etapa then
     insert into public.lead_eventos(lead_id,tipo,detalle)
       values(new.id,'etapa',jsonb_build_object('antes',old.etapa,'despues',new.etapa));
   end if;
   if new.bot_activo<>old.bot_activo then
     insert into public.lead_eventos(lead_id,tipo,detalle) values(new.id,'bot',jsonb_build_object('activo',new.bot_activo));
   end if;
 end if;
 return new;
end $$;
create trigger lead_actualizado before insert or update on public.leads for each row execute function private.lead_cambio();
create trigger lead_historia after insert or update on public.leads for each row execute function private.lead_cambio();

create function private.lead_contacto() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.leads set ultimo_contacto=new.created_at where id=new.lead_id
   and (ultimo_contacto is null or ultimo_contacto<new.created_at);
 return new;
end $$;
create trigger lead_contacto after insert on public.lead_mensajes for each row execute function private.lead_contacto();

create function public.lead_set_etapa(lead_id uuid, etapa text) returns void
language plpgsql security invoker set search_path='' as $$
declare hoy date:=(now() at time zone 'America/Argentina/Cordoba')::date;
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 update public.leads l set etapa=$2,
   trial_inicio=case when $2='prueba_activa' and l.etapa<>'prueba_activa' then hoy else l.trial_inicio end,
   trial_fin=case when $2='prueba_activa' and l.etapa<>'prueba_activa' then hoy+15 else l.trial_fin end
 where l.id=$1;
 if not found then raise no_data_found; end if;
end $$;
revoke all on function public.lead_set_etapa(uuid,text) from public,anon;
grant execute on function public.lead_set_etapa(uuid,text) to authenticated;

create function private.lead_vencimientos() returns void language sql set search_path='' as $$
 update public.leads set etapa='por_vencer'
 where etapa='prueba_activa' and trial_fin<=(now() at time zone 'America/Argentina/Cordoba')::date+3;
$$;
revoke all on function private.lead_vencimientos(),private.lead_contacto(),private.lead_cambio() from public,anon,authenticated;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
   perform cron.schedule('lead-vencimientos','5 3 * * *','select private.lead_vencimientos()');
 end if;
end $$;

-- Sólo datos del listado. Los mensajes y notas se leen al abrir una ficha.
create view public.lead_lista with (security_invoker=true) as
 select l.id,l.nombre_contacto,l.nombre_alojamiento,l.localidad,l.whatsapp,l.origen,l.etapa,
 l.created_at,l.ultimo_contacto,l.proximo_seguimiento,l.trial_fin,
 case when l.ultimo_contacto is null then l.created_at else
  (select min(m.created_at) from public.lead_mensajes m where m.lead_id=l.id and m.direccion='in'
   and m.created_at>coalesce((select max(o.created_at) from public.lead_mensajes o
     where o.lead_id=l.id and o.direccion='out'),'-infinity')) end as pendiente_desde
 from public.leads l;
revoke all on public.lead_lista from public,anon,authenticated;
grant select on public.lead_lista to authenticated;

-- Alojamiento asociado en el momento de cada interacción, si ya existía.
create function private.lead_sede() returns trigger language plpgsql set search_path='' as $$
begin
 select property_id into new.property_id from public.leads where id=new.lead_id;
 return new;
end $$;
create trigger lead_sede before insert on public.lead_eventos for each row execute function private.lead_sede();
create trigger lead_sede before insert on public.lead_mensajes for each row execute function private.lead_sede();
