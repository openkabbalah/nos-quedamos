-- Se conservan los permisos existentes de public.wa_ingreso.
create or replace function public.wa_ingreso(items jsonb) returns void language plpgsql security definer set search_path='' as $$
declare x jsonb; l public.leads; m uuid; autor_msg text; vivo boolean; instante timestamptz;
begin
 for x in select jsonb_array_elements(items) loop
   if exists(select from public.lead_mensajes where wamid=x->>'id') then continue; end if;
   autor_msg:=x->>'author'; vivo:=not (x->>'history')::boolean;
   instante:=least(now(),to_timestamp((x->>'at')::bigint));
   -- Un contacto nuevo que escribe en vivo arranca con el bot activo. El historial importado y los chats de Fer no.
   insert into public.leads(whatsapp,origen,bot_activo) values(x->>'phone',case when (x->>'ad')::boolean then 'anuncio' else 'bot' end,
     (autor_msg='lead' and vivo and not coalesce((x->>'stop')::boolean,false)))
    on conflict(whatsapp) do nothing;
   select * into strict l from public.leads where whatsapp=x->>'phone' for update;
   insert into public.lead_mensajes(lead_id,created_at,direccion,autor,texto,wamid,bot_media,bot_pendiente)
    values(l.id,instante,case when autor_msg='lead' then 'in' else 'out' end,autor_msg,x->>'text',x->>'id',
    case when vivo and autor_msg='lead' then x->>'media' end,
    case when vivo and autor_msg='lead' and l.bot_baja is null and (
      l.bot_activo or l.bot_pausa<=now() or (
        l.bot_estado ? 'derivacion' and not (l.bot_estado ? 'aviso')
        and l.etapa not in ('cliente','perdido') and not coalesce((x->>'stop')::boolean,false)
        and (l.bot_estado->>'derivacion')::timestamptz > clock_timestamp()-interval '12 hours'
        and instante >= date_trunc('second',(l.bot_estado->>'derivacion')::timestamptz)
      )
    ) then clock_timestamp() end)
    on conflict(wamid) do nothing returning id into m;
   if m is null then continue; end if;
   if autor_msg='lead' and (x->>'stop')::boolean then
     update public.leads set bot_baja=now(),bot_estado='{}' where id=l.id;
   elsif vivo and autor_msg='fer' and l.bot_estado ? 'derivacion' then
     -- Fer ya se hizo cargo. Sigue pausado hasta la reactivación manual.
     update public.leads set bot_estado=bot_estado-'derivacion'-'aviso' where id=l.id;
   elsif vivo and autor_msg='fer' and (l.bot_activo or l.bot_pausa is not null) then
     update public.leads set bot_activo=false,bot_pausa=greatest(bot_pausa,instante+interval '12 hours') where id=l.id;
   end if;
 end loop;
end $$;
