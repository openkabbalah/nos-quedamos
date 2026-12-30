-- Las notificaciones del equipo de cada alojamiento salen por el mismo envío que los avisos al dueño.
alter table private.fer_avisos add column target text, add column mail boolean not null default true;

create or replace function public.fer_avisos_tomar() returns jsonb language sql security definer set search_path='' as $$
 with tomados as (
   update private.fer_avisos set attempts=attempts+1, retry_at=now()+interval '2 minutes'
   where id in (select id from private.fer_avisos where sent_at is null and attempts<5 and retry_at<=now()
     order by created_at limit 10 for update skip locked)
   returning id,title,body,path,attempts,target,mail
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'body',t.body,'path',t.path,'attempts',t.attempts,
   'mail',t.mail,'email',coalesce(t.target,(select email from private.fer_destino limit 1)))),'[]'::jsonb) from tomados t
$$;

create function private.push_mensaje() returns trigger language plpgsql security definer set search_path='' as $$
begin
 begin
  if new.channel='email' and new.status='queued' and exists(select from public.push_targets(new.recipient)) then
   insert into private.fer_avisos(ref,title,body,path,target,mail,retry_at)
   values('mensaje:'||new.id, new.event||' · '||left(coalesce(new.sender,''),60),
     left(regexp_replace(replace(new.body,'{app}',''),'\s+',' ','g'),140),'/panel',new.recipient,false,
     coalesce(new.retry_at,now()))
   on conflict (ref) do nothing;
   perform private.fer_despachar();
  end if;
 exception when others then raise warning 'No se pudo encolar la notificación';
 end;
 return new;
end $$;
revoke execute on function private.push_mensaje() from public, anon, authenticated;
create trigger push_mensaje after insert on public.message_log for each row execute function private.push_mensaje();
