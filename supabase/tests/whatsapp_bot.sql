begin;
do $$
declare
 x jsonb:=jsonb_build_object('id','in1','text','hola','author','lead','at',floor(extract(epoch from now())),'history',false,'phone','+5493510000001');
 l uuid; m uuid; p uuid; job jsonb;
begin
 perform wa_ingreso(jsonb_build_array(x,x));
 select id into strict l from leads where origen='bot';
 if (select count(*) from lead_mensajes where lead_id=l)<>1 then raise exception 'Duplicado'; end if;
 job:=wa_siguiente(); m:=(job->>'id')::uuid;
 if m is null or wa_siguiente() is not null then raise exception 'Cola'; end if;
 perform wa_accion(m,'estado','{"paso":"consentir","perfil":{"cantidad":2}}');
 perform wa_accion(m,'enviado','{"wamid":"out1","texto":"prueba"}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"in2","text":"Acepto"}'));
 job:=wa_siguiente(); m:=(job->>'id')::uuid;
 if jsonb_array_length(job->'history') is distinct from 2 then raise exception 'Historial incompleto'; end if;
 perform wa_accion(m,'estado','{"paso":"tipos","consentimiento":true}');
 if not exists(select from lead_eventos where lead_id=l and tipo='consentimiento' and detalle->>'texto'='Acepto')
 then raise exception 'Falta consentimiento exacto'; end if;
 perform wa_accion(m,'fin','{}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"in3","text":"correo"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'estado','{"paso":"confirmar","perfil":{"email":"prueba@example.test"}}');
 begin
   perform wa_accion(m,'alta','{}');
   raise exception 'Sin confirmación';
 exception when insufficient_privilege then null; end;
 perform wa_accion(m,'fin','{}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"in4","text":"Dale"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'alta','{"acepta":true,"perfil":{"email":"prueba@example.test","nombre":"Posada","localidad":"Córdoba","tipos":[{"nombre":"Doble","cantidad":2,"capacidad":2,"precio":70000}],"ingreso":"15:00","salida":"10:00","galeria":[]}}');
 select property_id into strict p from leads where id=l and etapa='prueba_activa' and trial_fin=trial_inicio+15;
 if p is null or (select count(*) from units where property_id=p)<>2 or
 (select booking_page(slug) from properties where id=p) is not null then raise exception 'Borrador'; end if;
 perform wa_accion(m,'fin','{}');
 -- Dos mensajes en cola tras la misma derivación sólo habilitan un aviso.
 perform wa_ingreso(jsonb_build_array(x||'{"id":"pedir-fer"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'escalar','{}');
 if not exists(select from leads where id=l and not bot_activo and bot_estado ? 'derivacion')
   then raise exception 'Falta derivación'; end if;
 update leads set bot_estado=bot_estado||jsonb_build_object('derivacion',now()-interval '1 minute') where id=l;
 perform wa_ingreso(jsonb_build_array(x||'{"id":"aviso1"}',x||'{"id":"aviso2"}'));
 job:=wa_siguiente(); m:=(job->>'id')::uuid;
 if job->>'enabled' is distinct from 'false' then raise exception 'Bot reactivado'; end if;
 update private.wa_reloj set siguiente=now()-interval '1 second';
 if wa_accion(m,'permiso_aviso','{}') is distinct from 'true'::jsonb then raise exception 'Aviso denegado'; end if;
 perform wa_accion(m,'enviado','{"wamid":"aviso-fer","texto":"Aviso"}');
 m:=(wa_siguiente()->>'id')::uuid;
 if m is null or wa_accion(m,'permiso_aviso','{}') is not null then raise exception 'Aviso repetido'; end if;
 perform wa_accion(m,'fin','{}');
 update leads set bot_activo=true where id=l;
 if exists(select from leads where id=l and (bot_estado ? 'aviso' or bot_estado ? 'derivacion'))
   then raise exception 'Aviso pendiente tras reactivar'; end if;
 perform wa_ingreso(jsonb_build_array(x||'{"id":"h","author":"fer","history":true}'));
 if not (select bot_activo from leads where id=l) then raise exception 'Historial'; end if;
 perform wa_ingreso(jsonb_build_array(x||'{"id":"interrumpido"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_ingreso(jsonb_build_array(x||'{"id":"echo" ,"author":"fer"}'));
 if not exists(select from leads where id=l and not bot_activo and bot_pausa>now()+interval '11 hours') then raise exception 'Echo'; end if;
 if wa_accion(m,'permiso','{}') is not null then raise exception 'Envío durante pausa'; end if;
 update leads set bot_activo=true where id=l;
 perform wa_ingreso(jsonb_build_array(x||'{"id":"in5","stop":true}'));
 update leads set bot_activo=true where id=l;
 if not exists(select from leads where id=l and not bot_activo and motivo_perdida='opt-out') then raise exception 'Baja'; end if;
end $$;
-- La invitación pendiente no equivale a permiso de publicación.
insert into auth.users(id,email,email_confirmed_at) values ('20000000-0000-4000-8000-000000000001','prueba@example.test',now());
select set_config('test.borrador',(select id::text from properties where status='draft'),true);
set local role authenticated;
set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
do $$
declare p uuid:=current_setting('test.borrador')::uuid;
begin
 begin perform publicar_borrador(p); raise exception 'Publicación sin rol'; exception when insufficient_privilege then null; end;
 perform accept_team();
 perform publicar_borrador(p);
 if not exists(select from properties where id=p and status='active') then raise exception 'Publicación'; end if;
 begin perform wa_siguiente(); raise exception 'Cola pública'; exception when insufficient_privilege then null; end;
end $$;
rollback;
