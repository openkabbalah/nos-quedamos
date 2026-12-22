begin;
do $$
declare
 paso_actual text; r jsonb; l uuid; m uuid; a jsonb; t timestamptz:='2026-01-06 11:00-03';
 x jsonb:=jsonb_build_object('id','inicio','text','hola','author','lead','at',floor(extract(epoch from now())),'history',false,'phone','+5493510000098');
begin
 perform wa_ingreso(jsonb_build_array(x));
 select id into strict l from leads where whatsapp=x->>'phone';
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'estado','{"paso":"fotos","perfil":{"cantidad":2},"fotos":[],"avisoFotos":true}');
 perform wa_accion(m,'enviado','{"texto":"¿Querés sumar fotos?","wamid":"oferta"}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"sin-fotos","text":"No","stop":true}'));
 assert (select bot_baja is null from leads where id=l);
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'estado','{"paso":"confirmar","resumen":true,"perfil":{"email":"test@example.test","cantidad":2}}');
 perform wa_accion(m,'enviado','{"texto":"Resumen","wamid":"resumen"}');
 assert not exists(select from lead_eventos where lead_id=l and tipo='consentimiento');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"ok","text":"Confirmo"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'alta','{"acepta":true,"perfil":{"email":"test@example.test","nombre":"Posada","localidad":"Córdoba","cantidad":2,"tipos":[{"nombre":"Doble","cantidad":2,"capacidad":2,"precio":70000}],"ingreso":"15:00","salida":"10:00","galeria":[]}}');
 assert (select etapa='prueba_activa' and trial_fin=trial_inicio+15 from leads where id=l);
 assert (select count(*) from lead_eventos where lead_id=l and tipo='consentimiento' and detalle->>'version'='3')=1;
 a:=wa_aviso_fer();
 assert a->>'motivo'='alta' and a->>'fotos'='0' and a->>'unidades'='2';
 assert wa_aviso_fer() is null;
 perform wa_accion(m,'fin','{}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"pregunta","text":"¿Integraciones?"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'escalar','{"revisar":true}');
 assert exists(select from lead_eventos where lead_id=l and tipo='pregunta_sin_respuesta' and detalle->>'mensaje'=m::text);

 insert into leads(whatsapp,bot_activo,bot_estado) values('+5493510000099',true,'{"paso":"tipos","fotos":["1"]}') returning id into l;
 insert into lead_mensajes(lead_id,autor,direccion,texto,created_at) values
 (l,'lead','in','Casa',t-interval '1 minute'),(l,'bot','out','¿Capacidad?',t);
 assert not exists(select from private.wa_avisos_fer(t+interval '1 hour') where lead=l);
 assert exists(select from private.wa_avisos_fer(t+interval '61 minutes') where lead=l and fotos=1);
 assert not exists(select from private.wa_avisos_fer(t+interval '11 hours') where lead=l);
 insert into lead_eventos(lead_id,tipo,detalle) values(l,'aviso_fer','{"motivo":"espera","origen":"prueba"}');
 assert not exists(select from private.wa_avisos_fer(t+interval '2 hours') where lead=l);
 assert not exists(select from private.wa_plantillas(t+interval '24 hours') where lead=l);
 insert into lead_eventos(lead_id,tipo) values(l,'motor_visto');
 foreach paso_actual in array array['nombre','localidad','tipos','fotos','confirmar'] loop
   update leads set bot_estado=jsonb_build_object('paso',paso_actual) where id=l;
   assert (select nombre from private.wa_plantillas(t+interval '25 hours') where lead=l)
     is not distinct from 'alta_incompleta';
 end loop;
 update leads set property_id=(select id from properties limit 1) where id=l;
 assert not exists(select from private.wa_plantillas(t+interval '25 hours') where lead=l);
 update leads set property_id=null where id=l;
 insert into lead_eventos(lead_id,tipo,detalle) values(l,'plantilla_reservada','{"plantilla":"seguimiento_prueba"}');
 assert not exists(select from private.wa_plantillas(t+interval '25 hours') where lead=l);
 delete from lead_eventos where lead_id=l and tipo='plantilla_reservada';
 update private.wa_reloj set siguiente=now()-interval '1 second';
 r:=private.wa_reservar_plantilla(t+interval '25 hours');
 assert r @> '{"nombre":"alta_incompleta","nombre_contacto":"buenas"}';
 update leads set bot_estado='{}' where id=l;
 assert not exists(select from private.wa_plantillas(t+interval '25 hours') where lead=l);
 delete from lead_eventos where lead_id=l and tipo='plantilla_reservada';
 update leads set bot_baja=now() where id=l;
 assert not exists(select from private.wa_plantillas(t+interval '25 hours') where lead=l);
 assert not has_function_privilege('anon','wa_aviso_fer()','execute');
end $$;
rollback;
