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

-- Turnos y recordatorios del bot de leads. Reloj de Córdoba controlado.
begin;
do $$
declare
 x jsonb:=jsonb_build_object('id','lote1','text','Sensaciones serranas','author','lead','at',floor(extract(epoch from now())),'history',false,'phone','+5493510000012');
 l uuid; j jsonb; t timestamptz:='2026-12-21 11:00:00+00'; r uuid;
begin
 perform wa_ingreso(jsonb_build_array(x,x||'{"id":"lote2","text":"Casa grande"}'));
 select id into strict l from leads where whatsapp=x->>'phone';
 if wa_lote() is not null then raise exception 'Respondió antes de 8 segundos'; end if;
 -- PGlite puede asignar el mismo milisegundo a ambos mensajes y ordenar por UUID.
 update lead_mensajes set bot_pendiente=now()-case when wamid='lote1' then interval '10 seconds' else interval '9 seconds' end where lead_id=l;
 j:=wa_lote();
 if j->>'text' is distinct from E'Sensaciones serranas\nCasa grande' or wa_lote() is not null
 then raise exception 'No agrupó el turno: %',j->>'attempt'; end if;
 perform wa_accion((j->>'id')::uuid,'estado','{"paso":"consentir"}');
 perform wa_accion((j->>'id')::uuid,'enviado','{"wamid":"lote_out","texto":"¿Aceptás?"}');
 if wa_lote() is not null then raise exception 'Turno duplicado'; end if;
 update lead_mensajes set created_at=t-case when autor='lead' then interval '4 hours' else interval '3 hours' end where lead_id=l;
 if exists(select from private.wa_candidatos(t-interval '1 minute')) or exists(select from private.wa_agenda(t+interval '13 hours') where programado is not null)
 then raise exception 'Fuera de horario'; end if;
 if not exists(select from private.wa_candidatos(t) where lead=l) then raise exception 'Falta recordatorio'; end if;
 update leads set bot_activo=false,bot_pausa=now()+interval '12 hours' where id=l;
 if exists(select from private.wa_candidatos(t)) then raise exception 'Pausa humana'; end if;
 update leads set bot_activo=true,etapa='calificado' where id=l;
 if exists(select from private.wa_candidatos(t)) then raise exception 'Etapa avanzada'; end if;
 update leads set etapa='nuevo' where id=l;
 update lead_mensajes set created_at=t-interval '21 hours' where lead_id=l and autor='lead';
 if not exists(select from private.wa_candidatos(t)) then raise exception 'Todavía hay ventana'; end if;
 update lead_mensajes set created_at=t-interval '25 hours' where lead_id=l and autor='lead';
 if exists(select from private.wa_candidatos(t)) then raise exception 'Ventana cerrada'; end if;
 update lead_mensajes set created_at=t-interval '1 hour' where lead_id=l and autor='lead';
 if exists(select from private.wa_candidatos(t)) then raise exception 'El lead ya respondió'; end if;
 update lead_mensajes set created_at=t-interval '4 hours' where lead_id=l and autor='lead';
 r:=(private.wa_recordatorio(t)->>'id')::uuid;
 if r is null or exists(select from private.wa_candidatos(t)) then raise exception 'Reserva duplicada'; end if;
 perform wa_resultado_recordatorio(r,'Seguimos','recordatorio1');
 perform wa_resultado_recordatorio(r,'Seguimos','recordatorio2');
 if (select count(*) from lead_eventos where lead_id=l and tipo='recordatorio_enviado')<>1
 or (select count(*) from lead_mensajes where lead_id=l and autor='bot')<>2 then raise exception 'Envío duplicado'; end if;
end $$;
rollback;

begin;
do $$
declare l uuid; t timestamptz:='2026-12-21 11:00:00+00'; estado jsonb;
begin
 foreach estado in array array['{"paso":"fotos"}','{"oferta":{"previous":{},"linkSent":true}}']::jsonb[] loop
   delete from leads where whatsapp='+5493510000044';
   insert into leads(whatsapp,origen,bot_activo,bot_estado) values('+5493510000044','bot',true,estado) returning id into l;
   insert into lead_mensajes(lead_id,direccion,autor,texto,created_at) values
     (l,'in','lead','Hola',t-interval '4 hours'),(l,'out','bot','Seguimos',t-interval '3 hours');
   if not exists(select from private.wa_candidatos(t) where lead=l) then raise exception 'Falta recordatorio %',estado; end if;
 end loop;
 insert into offers(token_hash,name,locality,whatsapp,channel)
 values(repeat('a',64),'Prueba','Córdoba','+5493510000044','web');
 if exists(select from private.wa_candidatos(t) where lead=l) then raise exception 'Ya había publicado'; end if;
end $$;
rollback;

begin;
set local timezone='America/Argentina/Cordoba';
do $$
declare caso record; l uuid; t timestamptz:='2026-12-19 20:45'; resultado jsonb;
begin
 for caso in select * from (values
   ('sábado normal','2026-12-19 10:00','2026-12-19 12:30'),
   ('cierra domingo','2026-12-19 20:00','2026-12-19 20:59'),
   ('mínimo de 30 minutos','2026-12-19 20:29','2026-12-19 20:59'),
   ('sábado tarde','2026-12-19 20:30',null),
   ('domingo antes de las 8','2026-12-20 07:45',null),
   ('domingo hasta el lunes','2026-12-20 16:00','2026-12-21 08:00'),
   ('antes de abrir','2026-12-21 04:30','2026-12-21 08:00'),
   ('después de cerrar','2026-12-21 21:15','2026-12-22 08:00'),
   ('feriado fijo','2026-12-25 10:30','2026-12-26 08:00'),
   ('feriado trasladado','2026-11-23 12:00','2026-11-24 08:00'),
   ('viernes santo','2026-04-03 16:00','2026-04-04 08:00'),
   ('carnaval','2026-02-16 11:00',null),
   ('víspera de feriado','2026-12-24 20:00','2026-12-24 20:59'),
   ('cambio de año','2026-12-31 22:00',null)
 ) as casos(nombre,entrada,esperado) loop
   if private.wa_horario(caso.entrada::timestamptz) is distinct from caso.esperado::timestamptz
   then raise exception 'Horario incorrecto para %',caso.nombre; end if;
 end loop;
 insert into leads(whatsapp,origen,bot_activo,bot_estado) values('+5493510000033','bot',true,'{"paso":"nombre"}') returning id into l;
 insert into lead_mensajes(lead_id,direccion,autor,texto,created_at) values
   (l,'in','lead','Hola',t),(l,'out','bot','¿Cómo se llama?',t+interval '10 seconds');
 resultado:=private.wa_recordatorio(t+interval '1 minute');
 if resultado is distinct from '{"manual":true}'::jsonb
   or private.wa_recordatorio(t+interval '2 minutes') is not null
   or (select count(*) from lead_eventos where lead_id=l and tipo='sin recontacto posible')<>1
 then raise exception 'Debe marcarse una sola vez para Fer'; end if;
end $$;
rollback;

begin;
do $$
declare l uuid; m uuid; d jsonb; destino text:='+5493530001234';
begin
 insert into public.leads(whatsapp,bot_activo,bot_estado) values('+5493510000999',false,'{"paso":"email","derivacion":"2026-12-22"}') returning id into l;
 insert into public.lead_mensajes(lead_id,autor,direccion,texto) values(l,'lead','in','¿Hay alguien?') returning id into m;
 perform public.wa_entrada_fer(destino,123456);
 perform public.wa_entrada_fer(destino,100);
 d:=public.wa_aviso_whatsapp(destino,l,m,'derivacion');
 assert d->>'paso'='email' and (d->>'entrada')::numeric=123456000;
 assert public.wa_aviso_whatsapp(destino,l,m,'derivacion') is null;
 assert (select count(*) from public.lead_mensajes where lead_id=l)=1;
 assert not has_function_privilege('authenticated','wa_aviso_whatsapp(text,uuid,uuid,text)','execute');
end $$;
rollback;

-- El alta por WhatsApp arma el link con el nombre y publica sólo tras "¿La publico?".
begin;
do $$
declare l public.leads; a uuid; b uuid; org uuid;
begin
 insert into public.leads(whatsapp,origen) values('+5493510000099','bot') returning * into l;
 for a in select gen_random_uuid() from generate_series(1,2) loop
   insert into public.organizations(property_id,name) values(a,'Casa Ñandú') returning id into org;
   insert into public.properties(id,organization_id,status,name,slug,location,check_in,check_out)
    values(a,org,'draft','Casa Ñandú','alojamiento-'||replace(a::text,'-',''),'Córdoba','14:00','10:00');
   perform private.bot_publicar(l,a,'{"nombre":"Casa Ñandú","publicar":true}');
   b:=a;
 end loop;
 if not exists(select from public.properties where slug='casa-nandu' and status='draft')
   or not exists(select from public.properties where id=b and slug='casa-nandu-2')
 then raise exception 'Link o publicación sin el resumen nuevo'; end if;
 l.bot_estado:='{"publica":true}';
 perform private.bot_publicar(l,b,'{"nombre":"Casa Ñandú","publicar":true}');
 if not exists(select from public.properties where id=b and status='active')
 then raise exception 'No publicó'; end if;
end $$;
rollback;
