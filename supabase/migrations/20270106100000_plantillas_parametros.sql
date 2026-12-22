-- Un dato incompleto no es un intento de envío. El índice de envíos no incluye este evento.
create unique index wa_no_corresponde_unica on public.lead_eventos(lead_id,(detalle->>'plantilla'))
 where tipo='plantilla_no_corresponde';

create function private.wa_datos_completos(nombre text, alojamiento text, fin date)
returns boolean language sql immutable set search_path='' as $$
 select case nombre
   when 'seguimiento_prueba' then coalesce(alojamiento ~ U&'[^[:space:][:cntrl:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]',false)
   when 'prueba_por_vencer' then fin is not null and isfinite(fin)
   else false end
$$;

-- Tras registrar la omisión, ni el cron ni el consumidor vuelven a elegir al lead
-- hasta que se corrija el dato y todavía corresponda por etapa y horario.
alter function private.wa_plantillas(timestamptz) rename to wa_candidatas_plantilla;
create function private.wa_plantillas(instante timestamptz)
returns table(lead uuid,nombre text,entrada timestamptz,cierre timestamptz)
language sql stable set search_path='' as $$
 select c.* from private.wa_candidatas_plantilla(instante) c join public.leads l on l.id=c.lead
 where private.wa_datos_completos(c.nombre,l.nombre_alojamiento,l.trial_fin)
 or not exists(select from public.lead_eventos e where e.lead_id=l.id
   and e.tipo='plantilla_no_corresponde' and e.detalle->>'plantilla'=c.nombre)
$$;

create function private.wa_reservar_plantilla(instante timestamptz)
returns jsonb language plpgsql set search_path='' as $$
declare l public.leads; c record; intento uuid;
begin
 -- Procesar las omisiones en lote, sin ocupar el turno de otro alojamiento.
 insert into public.lead_eventos(lead_id,tipo,detalle)
 select x.lead,'plantilla_no_corresponde',jsonb_build_object('plantilla',x.nombre,'motivo','faltan datos')
 from private.wa_plantillas(instante) x join public.leads a on a.id=x.lead
 where not private.wa_datos_completos(x.nombre,a.nombre_alojamiento,a.trial_fin)
 on conflict do nothing;
 select a.* into l from private.wa_plantillas(instante) x join public.leads a on a.id=x.lead
 where private.wa_datos_completos(x.nombre,a.nombre_alojamiento,a.trial_fin)
 order by a.trial_fin,x.entrada limit 1 for update of a skip locked;
 if not found then return null; end if;
 select * into c from private.wa_plantillas(instante) where lead=l.id;
 if not found or not private.wa_datos_completos(c.nombre,l.nombre_alojamiento,l.trial_fin)
 then return null; end if;
 update private.wa_reloj set siguiente=clock_timestamp()+interval '51 milliseconds' where siguiente<=clock_timestamp();
 if not found then return null; end if;
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(l.id,'plantilla_reservada',jsonb_build_object('plantilla',c.nombre))
 on conflict do nothing returning id into intento;
 if not found then return null; end if;
 return jsonb_build_object('id',intento,'phone',l.whatsapp,'nombre',c.nombre,
   'nombre_contacto',coalesce(substring(l.nombre_contacto from '[^[:space:][:cntrl:]]+'),'buenas'),
   'nombre_alojamiento',l.nombre_alojamiento,'trial_fin',l.trial_fin,
   'at',extract(epoch from c.entrada)*1000,'hasta',extract(epoch from c.cierre)*1000);
end $$;

create or replace function public.wa_reservar_plantilla() returns jsonb
language sql security definer set search_path='' as $$
 select private.wa_reservar_plantilla(clock_timestamp())
$$;

-- Defensa adicional si el consumidor descarta el valor al sanearlo antes de llamar a Graph.
create function public.wa_omitir_plantilla(intento uuid) returns void
language sql security definer set search_path='' as $$
 with reserva as (
   delete from public.lead_eventos where id=intento and tipo='plantilla_reservada'
   returning lead_id,detalle
 )
 insert into public.lead_eventos(lead_id,tipo,detalle)
 select lead_id,'plantilla_no_corresponde',detalle||'{"motivo":"faltan datos"}'::jsonb from reserva
 on conflict do nothing
$$;

revoke all on function private.wa_datos_completos(text,text,date),private.wa_plantillas(timestamptz),
 private.wa_reservar_plantilla(timestamptz),public.wa_omitir_plantilla(uuid),public.wa_reservar_plantilla()
 from public,anon,authenticated;
grant execute on function public.wa_omitir_plantilla(uuid),public.wa_reservar_plantilla() to service_role;
