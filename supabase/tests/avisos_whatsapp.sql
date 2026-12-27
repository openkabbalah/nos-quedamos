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
