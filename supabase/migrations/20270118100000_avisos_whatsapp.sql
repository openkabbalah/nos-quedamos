-- El borrador vive en el estado privado del lead. Solo se guarda el hash del enlace.
create unique index wa_aviso_digest on public.leads ((bot_estado#>>'{gratuito,digest}'))
 where bot_estado#>>'{gratuito,digest}' is not null;

create function public.wa_aviso_previo(digest text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status','borrador','profile',bot_estado#>'{gratuito,payload,profile}')
 from public.leads where bot_estado#>>'{gratuito,digest}'=digest
 and bot_baja is null and bot_activo and etapa not in ('perdido','cliente')
$$;

-- Crear y consumir el resumen en una sola transacción. No aceptar datos del turno de confirmación.
create function public.wa_publicar_aviso(mid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 m public.lead_mensajes; l public.leads; draft jsonb; payload jsonb;
begin
 select * into m from public.lead_mensajes where id=mid for update;
 if not found or m.bot_pendiente is null or m.bot_intentos<>1 or m.autor<>'lead'
   or lower(btrim(m.texto))<>'publicar' or m.created_at<=clock_timestamp()-interval '24 hours'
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
revoke all on function public.wa_aviso_previo(text),public.wa_publicar_aviso(uuid) from public,anon,authenticated;
grant execute on function public.wa_aviso_previo(text),public.wa_publicar_aviso(uuid) to service_role;

-- Un «no» aislado a la pregunta de novedades no es una baja de todo el canal.
-- Solo se llama con la opción habilitada. Las demás bajas siguen por wa_ingreso.
create function public.wa_ingreso_avisos(items jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 for item in select jsonb_array_elements(items) loop
   if item->>'author'='lead' and item->>'history'='false' and lower(trim(item->>'text')) ~ '^no[.! ]*$'
      and exists (select from public.leads where whatsapp=item->>'phone'
                  and bot_activo and bot_baja is null and bot_estado @> '{"gratuito":{"askingNews":true}}' for update)
   then item:=item||'{"stop":false}'::jsonb; end if;
   perform public.wa_ingreso(jsonb_build_array(item));
 end loop;
end $$;
revoke all on function public.wa_ingreso_avisos(jsonb) from public,anon,authenticated;
grant execute on function public.wa_ingreso_avisos(jsonb) to service_role;
