-- Ventana propia de Fer. Nunca se copia el contenido del aviso a lead_mensajes.
alter table private.wa_reloj add column fer_destino bytea, add column fer_entrada timestamptz;

create function public.wa_entrada_fer(numero text,segundos bigint) returns void
language sql security definer set search_path='' as $$
 update private.wa_reloj set fer_destino=sha256(convert_to(numero,'UTF8')),
   fer_entrada=least(clock_timestamp(),to_timestamp(segundos))
 where numero ~ '^\+[1-9][0-9]{9,14}$' and segundos>0
 and (fer_destino is distinct from sha256(convert_to(numero,'UTF8')) or fer_entrada<to_timestamp(segundos))
$$;

create unique index aviso_fer_whatsapp_unico on public.lead_eventos((detalle->>'origen'))
 where tipo='aviso_fer_whatsapp';

create function public.wa_aviso_whatsapp(destino text,lead uuid,origen uuid,motivo text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.leads; entrada timestamptz; consulta text;
begin
 select * into l from public.leads where id=lead and whatsapp<>destino;
 if not found then return null; end if;
 if motivo='derivacion' then
   select texto into consulta from public.lead_mensajes where id=origen and lead_id=lead and autor='lead';
   if not found or not (l.bot_estado ? 'derivacion') then return null; end if;
 elsif motivo='espera' then
   if not exists(select from public.lead_eventos where id=origen and lead_id=lead
     and tipo='aviso_fer' and detalle->>'motivo'='espera') then return null; end if;
   select texto into consulta from public.lead_mensajes where lead_id=lead and autor='lead' order by created_at desc limit 1;
 else return null;
 end if;
 select fer_entrada into entrada from private.wa_reloj where fer_destino=sha256(convert_to(destino,'UTF8'));
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(lead,'aviso_fer_whatsapp',jsonb_build_object('origen',origen,'motivo',motivo))
 on conflict do nothing;
 if not found then return null; end if;
 return jsonb_build_object('entrada',extract(epoch from entrada)*1000,'telefono',l.whatsapp,
   'consulta',consulta,'paso',l.bot_estado->>'paso','nombre',l.nombre_alojamiento,'localidad',l.localidad);
end $$;

revoke all on function public.wa_entrada_fer(text,bigint),public.wa_aviso_whatsapp(text,uuid,uuid,text)
 from public,anon,authenticated;
grant execute on function public.wa_entrada_fer(text,bigint),public.wa_aviso_whatsapp(text,uuid,uuid,text) to service_role;
