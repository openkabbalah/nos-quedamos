begin;
delete from private.fer_avisos;
insert into private.fer_destino values ('dueno@example.test');
insert into public.offers(token_hash,name,locality,whatsapp,guests,photo,channel)
  values (repeat('a',64),'Cabaña aviso','Salta','+5493510000123',4,null,'web');
do $$ declare a jsonb; begin
 a := public.fer_avisos_tomar();
 if jsonb_array_length(a)<>1 or a->0->>'email'<>'dueno@example.test' or a->0->>'title'<>'Nueva oferta publicada'
   then raise exception 'Aviso de oferta incorrecto: %', a; end if;
 perform public.fer_aviso_listo((a->0->>'id')::uuid);
 if public.fer_avisos_tomar()<>'[]'::jsonb then raise exception 'Aviso repetido'; end if;
 if has_function_privilege('anon','public.fer_avisos_tomar()','execute') then raise exception 'Expuesto'; end if;
end $$;
insert into auth.users(id,email) values (gen_random_uuid(),'cliente-push@example.test');
insert into public.push_subscriptions(user_id,endpoint,p256dh,auth)
  select id,'https://push.example.test/1','p','a' from auth.users where email='cliente-push@example.test';
insert into public.message_log(property_id,event,channel,body,recipient,status,sender)
  select property_id,'Nueva reserva','email','Entrá a {app}/panel','cliente-push@example.test','queued','Cabaña'
  from public.properties limit 1;
do $$ declare a jsonb; begin
 a := public.fer_avisos_tomar();
 if jsonb_array_length(a)<>1 or a->0->>'email'<>'cliente-push@example.test' or (a->0->>'mail')::boolean
   then raise exception 'Notificación de cliente incorrecta: %', a; end if;
end $$;
rollback;
