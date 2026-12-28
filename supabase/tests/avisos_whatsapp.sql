begin;
do $$
declare
 x jsonb:=jsonb_build_object('id','free1','text','quiero publicar','author','lead','at',floor(extract(epoch from now())),'history',false,'phone','+5493510000001');
 m uuid; digest text:=repeat('b',64);
 draft jsonb:='{"gratuito":{"previous":{},"payload":{"slug":"aviso-wa","email":"owner@example.test","news":false,"profile":{"whatsapp":"5493510000001","name":"Casa","locality":"Merlo","province":"San Luis","capacity":3,"amenities":[],"photos":[]}}}}';
begin
 assert not has_function_privilege('authenticated','public.wa_publicar_aviso(uuid)','execute');
 assert not has_function_privilege('anon','public.wa_aviso_previo(text)','execute');
 perform wa_ingreso(jsonb_build_array(x));
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'estado','{"gratuito":{"askingNews":true}}');
 perform wa_accion(m,'enviado','{"texto":"¿Novedades?","wamid":"freeOut1"}');
 perform wa_ingreso_avisos(jsonb_build_array(x||'{"id":"free2","text":"No","stop":true}'));
 assert (select bot_baja is null from leads where whatsapp=x->>'phone');
 m:=(wa_siguiente()->>'id')::uuid;
 perform wa_accion(m,'estado',jsonb_set(draft,'{gratuito,digest}',to_jsonb(digest)));
 assert not wa_publicar_aviso(m);
 assert wa_aviso_previo(digest)#>>'{profile,name}'='Casa';
 assert wa_aviso_previo(repeat('a',64)) is null;
 assert not exists(select from free_listings where slug='aviso-wa');
 perform wa_accion(m,'enviado','{"texto":"Vista previa privada del aviso aviso-wa","wamid":"freeOut2"}');
 perform wa_ingreso(jsonb_build_array(x||'{"id":"free3","text":"Publicar"}'));
 m:=(wa_siguiente()->>'id')::uuid;
 assert wa_publicar_aviso(m);
 assert not wa_publicar_aviso(m);
 assert wa_aviso_previo(digest) is null;
 assert free_owner('read',digest,'{}')->>'status'='pendiente';
 assert free_public('aviso-wa',null) is null;
 perform wa_ingreso_avisos(jsonb_build_array(x||'{"id":"free4","text":"No","stop":true}'));
 assert (select bot_baja is not null from leads where whatsapp=x->>'phone');
end $$;
rollback;

begin;
do $$
declare
 x jsonb:=jsonb_build_object('author','lead','at',floor(extract(epoch from now())),'history',false,'phone','+5493510000002');
 j jsonb;
begin
 perform wa_ingreso(jsonb_build_array(x||'{"id":"inicio","text":"quiero publicar"}'));
 update lead_mensajes set bot_pendiente=null where wamid='inicio';
 for i in 1..15 loop
   perform wa_ingreso(jsonb_build_array(x||jsonb_build_object('id','foto'||i,'text','[foto]','media','9000'||i)));
 end loop;
 update lead_mensajes set bot_pendiente=clock_timestamp()-interval '1 minute' where wamid like 'foto%';
 j:=wa_lote();
 assert not (j->>'limited')::boolean, 'Las fotos no cuentan para el freno';
 for i in 1..13 loop
   perform wa_ingreso(jsonb_build_array(x||jsonb_build_object('id','txt'||i,'text','hola')));
 end loop;
 update lead_mensajes set bot_pendiente=null where wamid like 'foto%';
 update lead_mensajes set bot_pendiente=clock_timestamp()-interval '1 minute' where wamid like 'txt%';
 j:=wa_lote();
 assert (j->>'limited')::boolean, 'El freno de texto sigue activo';
end $$;
rollback;
