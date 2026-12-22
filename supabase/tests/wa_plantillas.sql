begin;
do $$
declare
 l uuid; t timestamptz:='2027-01-04 08:00-03'; i uuid;
begin
 insert into public.leads(whatsapp,etapa,trial_inicio,trial_fin,bot_activo)
 values('+5491100000123','calificado',null,null,true) returning id into l;
 insert into public.lead_mensajes(lead_id,autor,direccion,texto,created_at)
 values(l,'lead','in','prueba',t-interval '24 hours');
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 insert into public.lead_mensajes(lead_id,autor,direccion,texto,created_at)
 values(l,'bot','out','Demo',t-interval '24 hours');
 insert into public.lead_eventos(lead_id,tipo) values(l,'motor_visto');
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 update public.lead_mensajes set created_at=t-interval '5 days' where lead_id=l;
 update public.lead_mensajes set created_at=t-interval '4 days' where lead_id=l and autor='bot';
 assert exists(select from private.wa_plantillas(t) where lead=l and nombre='seguimiento_prueba');
 assert exists(select from private.wa_plantillas(t-interval '2 days') where lead=l);
 assert not exists(select from private.wa_plantillas(t-interval '1 day') where lead=l);
 assert not exists(select from private.wa_plantillas(t-interval '3 days') where lead=l);
 assert not exists(select from private.wa_plantillas(t-interval '1 second') where lead=l);
 assert not exists(select from private.wa_plantillas(t+interval '13 hours') where lead=l);
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(l,'plantilla_reservada','{"plantilla":"seguimiento_prueba"}') returning id into i;
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 perform public.wa_resultado_plantilla(i,'wamid.test.plantilla',null);
 perform public.wa_resultado_plantilla(i,'wamid.test.duplicado',null);
 assert (select count(*) from public.lead_mensajes where lead_id=l and autor='bot' and texto like 'Plantilla:%')=1;
 update public.leads set etapa='prueba_activa',trial_inicio='2026-12-30',trial_fin='2027-01-14' where id=l;
 t:=t+interval '7 days';
 assert exists(select from private.wa_plantillas(t) where lead=l and nombre='prueba_por_vencer');
 update public.leads set bot_activo=false where id=l;
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 update public.leads set bot_activo=true where id=l;
 insert into public.lead_eventos(lead_id,tipo,detalle)
 values(l,'plantilla_reservada','{"plantilla":"prueba_por_vencer"}') returning id into i;
 perform public.wa_resultado_plantilla(i,null,132001);
 assert (select not bot_activo and proximo_seguimiento is not null from public.leads where id=l);
 delete from public.lead_eventos where lead_id=l and tipo='plantilla_fallida';
 update public.leads set bot_baja=now(),bot_activo=true where id=l;
 assert not exists(select from private.wa_plantillas(t) where lead=l);
end $$;
do $$
declare l uuid; t timestamptz:='2027-01-04 09:00-03'; r jsonb;
begin
 insert into public.leads(whatsapp,etapa,trial_inicio,trial_fin,bot_activo,nombre_alojamiento)
 values('+5491100000124','calificado',null,null,true,E' \n ') returning id into l;
 insert into public.lead_mensajes(lead_id,autor,direccion,texto,created_at)
 values(l,'lead','in','prueba',t-interval '2 days');
 insert into public.lead_mensajes(lead_id,autor,direccion,texto,created_at)
 values(l,'bot','out','Demo',t-interval '26 hours');
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 insert into public.lead_eventos(lead_id,tipo) values(l,'motor_visto');
 assert private.wa_reservar_plantilla(t) is null;
 assert private.wa_reservar_plantilla(t) is null;
 assert (select count(*) from public.lead_eventos where lead_id=l and tipo='plantilla_no_corresponde')=1;
 assert not exists(select from public.lead_eventos where lead_id=l and tipo in ('plantilla_reservada','plantilla_fallida'));
 assert (select bot_activo and proximo_seguimiento is null from public.leads where id=l);
 update public.leads set nombre_alojamiento='Cabañas del Valle',nombre_contacto=E'  Carlos\n Pérez' where id=l;
 update private.wa_reloj set siguiente=now()-interval '1 second';
 r:=private.wa_reservar_plantilla(t);
 assert r is not null and r @> '{"nombre":"seguimiento_prueba","nombre_contacto":"Carlos","nombre_alojamiento":"Cabañas del Valle","trial_fin":null}';
 perform public.wa_resultado_plantilla((r->>'id')::uuid,'wamid.test.params',null);
 update public.leads set etapa='prueba_activa',trial_inicio='2027-01-04',trial_fin='2027-01-15',nombre_contacto=null,nombre_alojamiento=null where id=l;
 update private.wa_reloj set siguiente=now()-interval '1 second';
 r:=private.wa_reservar_plantilla(t+interval '8 days');
 assert r is not null and r @> '{"nombre":"prueba_por_vencer","nombre_contacto":"buenas","trial_fin":"2027-01-15"}';
 perform public.wa_omitir_plantilla((r->>'id')::uuid);
 assert not exists(select from public.lead_eventos where lead_id=l and tipo='plantilla_reservada');
 assert not has_function_privilege('anon','wa_omitir_plantilla(uuid)','execute');
end $$;
rollback;
