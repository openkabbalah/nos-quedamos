-- Mandar las 10 fotos del aviso juntas no es spam: hacía saltar el freno y el bot derivaba a Fer.
create or replace function public.wa_lote() returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.leads; m public.lead_mensajes; ids uuid[]; lote_texto text; fotos text[];
begin
 update public.leads set bot_activo=true where bot_pausa<=now() and bot_baja is null;
 -- Serializar con wa_ingreso y otros workers. Un turno en curso tiene alquiler de dos minutos.
 select a.* into l from public.leads a join lateral (
   select max(bot_pendiente) as ultimo from public.lead_mensajes
    where lead_id=a.id and bot_pendiente is not null
 ) cola on cola.ultimo<=clock_timestamp()-interval '4 seconds'
 order by cola.ultimo limit 1 for update of a skip locked;
 if not found then return null; end if;
 select array_agg(id order by bot_pendiente desc,id desc),
        string_agg(texto,E'\n' order by bot_pendiente,id),
        array_agg(bot_media order by bot_pendiente,id) filter(where bot_media is not null)
 into ids,lote_texto,fotos from public.lead_mensajes where lead_id=l.id and bot_pendiente is not null
 having max(bot_pendiente)<=clock_timestamp()-interval '4 seconds';
 if ids is null then return null; end if;
 select * into strict m from public.lead_mensajes where id=ids[1];
 -- Conservar cada original en la conversación. Sólo el último queda como dueño del turno.
 update public.lead_mensajes set bot_intentos=bot_intentos+1,
   bot_pendiente=case when id=m.id then clock_timestamp()+interval '2 minutes' end,
   bot_media=null where id=any(ids);
 return jsonb_build_object('id',m.id,'text',lote_texto,'medias',coalesce(fotos,'{}'),'state',l.bot_estado,
 'history',coalesce((select jsonb_agg(jsonb_build_object('direccion',h.direccion,'texto',h.texto)
    order by h.created_at,h.id) from (
      select id,created_at,direccion,texto from public.lead_mensajes
      where lead_id=l.id and not (id=any(ids)) and bot_pendiente is null
      order by created_at desc,id desc limit 8
    ) h),'[]'::jsonb),
 'phone',l.whatsapp,'attempt',(select max(bot_intentos) from public.lead_mensajes where id=any(ids)),
 'at',extract(epoch from m.created_at)*1000,
 'enabled',l.bot_activo and l.bot_baja is null and l.etapa not in ('cliente','perdido'),
 'limited',(select count(*) filter (where texto not in ('[foto]','[sin texto]'))>12 or count(*)>40
   from public.lead_mensajes where lead_id=l.id and direccion='in' and created_at>now()-interval '1 minute'));
end $$;
