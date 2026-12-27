-- Acepta variantes de PUBLICAR; el resto de los controles no cambia.
create or replace function public.wa_publicar_aviso(mid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 m public.lead_mensajes; l public.leads; draft jsonb; payload jsonb;
begin
 select * into m from public.lead_mensajes where id=mid for update;
 if not found or m.bot_pendiente is null or m.bot_intentos<>1 or m.autor<>'lead'
   or lower(btrim(m.texto))!~'^((si|sí|dale|ok),? )?(publicar+|publicalo|publicala|publícalo|publícala|publica|publicá)( (el aviso|gratis|por favor|porfa))?[^[:alnum:]]*$' or m.created_at<=clock_timestamp()-interval '24 hours'
 then return false; end if;
 select * into strict l from public.leads where id=m.lead_id for update;
 draft:=l.bot_estado->'gratuito';
 payload:=draft->'payload';
 if not l.bot_activo or l.bot_baja is not null or l.etapa in ('cliente','perdido')
    or payload is null or draft->>'digest' is null or l.bot_estado->>'turno'=mid::text
    or not exists(select from public.lead_mensajes b where b.lead_id=l.id and b.autor='bot'
      and b.texto='Vista previa privada del aviso '||(payload->>'slug') and b.created_at>=
      (select created_at from public.lead_mensajes where id=(l.bot_estado->>'turno')::uuid))
    or exists(select from public.lead_mensajes where lead_id=l.id and autor='fer' and created_at>=m.created_at)
    or (select count(*) from public.lead_mensajes where lead_id=l.id and autor='bot'
        and created_at>=date_trunc('day',now() at time zone 'America/Argentina/Cordoba') at time zone 'America/Argentina/Cordoba')>=30
 then return false; end if;
 perform public.free_owner('create',draft->>'digest',payload);
 update public.leads set bot_estado=coalesce(draft->'previous','{}') where id=l.id;
 return true;
end $$;
