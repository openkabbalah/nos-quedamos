begin;
do $$
declare
 l uuid; t timestamptz:='2027-01-04 08:00-03'; i uuid;
begin
 insert into public.leads(whatsapp,etapa,trial_inicio,trial_fin,bot_activo)
 values('+5491100000123','prueba_activa','2026-12-30','2027-01-14',true) returning id into l;
 insert into public.lead_mensajes(lead_id,autor,direccion,texto,created_at)
 values(l,'lead','in','prueba',t-interval '24 hours');
 assert not exists(select from private.wa_plantillas(t) where lead=l);
 update public.lead_mensajes set created_at=t-interval '5 days' where lead_id=l;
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
 assert (select count(*) from public.lead_mensajes where lead_id=l and autor='bot')=1;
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
rollback;
