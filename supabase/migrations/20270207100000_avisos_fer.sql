-- Avisos instantáneos al dueño de la plataforma: cada prueba gratis nueva y cada oferta publicada.
-- El correo de destino se carga aparte en private.fer_destino (el repositorio es público).
create table private.fer_destino (email text primary key check (email ~ '^[^@\s]+@[^@\s]+$'));
create table private.fer_avisos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ref text not null unique,
  title text not null,
  body text not null,
  path text not null,
  attempts int not null default 0,
  retry_at timestamptz not null default now(),
  sent_at timestamptz
);
revoke all on private.fer_destino, private.fer_avisos from public, anon, authenticated;

-- Despierta al bot con el mismo ticket que usa el reloj de la cola.
create function private.fer_despachar() returns void language plpgsql security definer set search_path='' as $$
declare t uuid;
begin
 if not exists(select from private.fer_avisos where sent_at is null and attempts<5 and retry_at<=now()) then return; end if;
 update private.wa_reloj set ticket=gen_random_uuid(),vence=now()+interval '55 seconds' returning ticket into t;
 perform net.http_post(url:=u.decrypted_secret,headers:=jsonb_build_object('x-ticket',t),body:='{}'::jsonb)
   from vault.decrypted_secrets u where u.name='whatsapp_bot_url';
exception when others then raise warning 'No se pudo despertar el envío de avisos';
end $$;
revoke execute on function private.fer_despachar() from public, anon, authenticated;

create function public.fer_avisos_tomar() returns jsonb language sql security definer set search_path='' as $$
 with tomados as (
   update private.fer_avisos set attempts=attempts+1, retry_at=now()+interval '2 minutes'
   where id in (select id from private.fer_avisos where sent_at is null and attempts<5 and retry_at<=now()
     order by created_at limit 10 for update skip locked)
   returning id,title,body,path,attempts
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'body',t.body,'path',t.path,
   'attempts',t.attempts,'email',(select email from private.fer_destino limit 1))),'[]'::jsonb) from tomados t
$$;
create function public.fer_aviso_listo(aviso uuid) returns void language sql security definer set search_path='' as $$
 update private.fer_avisos set sent_at=now() where id=aviso
$$;
revoke execute on function public.fer_avisos_tomar(), public.fer_aviso_listo(uuid) from public, anon, authenticated;
grant execute on function public.fer_avisos_tomar(), public.fer_aviso_listo(uuid) to service_role;

-- Un fallo del aviso nunca debe frenar un alta ni una publicación.
create function private.fer_avisar_prueba() returns trigger language plpgsql security definer set search_path='' as $$
begin
 begin
  if new.subscription_status='trial' and (tg_op='INSERT' or old.subscription_status is distinct from 'trial') then
   insert into private.fer_avisos(ref,title,body,path)
   select 'prueba:'||new.property_id, 'Nueva prueba gratis',
     coalesce((select concat_ws(' · ',p.name,coalesce(p.locality,p.location),p.whatsapp)
       from public.properties p where p.property_id=new.property_id limit 1),'Alojamiento nuevo'),
     '/admin'
   on conflict (ref) do nothing;
   perform private.fer_despachar();
  end if;
 exception when others then raise warning 'No se pudo encolar el aviso de prueba';
 end;
 return new;
end $$;
create function private.fer_avisar_oferta() returns trigger language plpgsql security definer set search_path='' as $$
begin
 begin
  if new.active then
   insert into private.fer_avisos(ref,title,body,path)
   values('oferta:'||new.id,'Nueva oferta publicada',concat_ws(' · ',new.name,new.locality,new.whatsapp),
     '/ofertas/'||new.id)
   on conflict (ref) do nothing;
   perform private.fer_despachar();
  end if;
 exception when others then raise warning 'No se pudo encolar el aviso de oferta';
 end;
 return new;
end $$;
revoke execute on function private.fer_avisar_prueba(), private.fer_avisar_oferta() from public, anon, authenticated;
create trigger fer_prueba after insert or update of subscription_status on public.organizations
 for each row execute function private.fer_avisar_prueba();
create trigger fer_oferta after insert on public.offers for each row execute function private.fer_avisar_oferta();

-- Reintento por si el primer envío falla.
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
  perform cron.schedule('fer-avisos','* * * * *','select private.fer_despachar()');
 end if;
end $$;
