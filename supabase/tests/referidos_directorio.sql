-- El aviso guarda la primera recomendación válida y el alta la respeta.
begin;
do $$
declare aid uuid; d text:=repeat('a',64); r jsonb; perfil jsonb;
begin
 insert into public.ambassadors(name,email,phone) values('Eli prueba','eli@prueba.test','+5493510000001') returning id into aid;
 insert into public.referral_codes(code,type,ambassador_id,label,commission_pct) values('ELIPRUEBA','ambassador',aid,'Eli',30);
 perfil:=jsonb_build_object('name','Cabaña Ref','locality','Cosquín','province','Córdoba','whatsapp','5493541000002',
   'capacity',4,'price',null,'photos','[]'::jsonb,'amenities','[]'::jsonb);
 r:=public.free_owner('create',d,jsonb_build_object('slug','ref-uno','email','duenio@prueba.test','profile',
   perfil||'{"price":"100"}','ref','eliprueba'));
 assert r->>'referral_code'='ELIPRUEBA','guarda el código';
 -- Código inexistente o propio: se publica igual, sin asignar.
 r:=public.free_owner('create',repeat('b',64),jsonb_build_object('slug','ref-dos','email','otro@prueba.test','profile',
   perfil||'{"price":"100","whatsapp":"5493541000003"}','ref','NOEXISTE'));
 assert r->>'referral_code' is null,'código inválido';
 r:=public.free_owner('create',repeat('c',64),jsonb_build_object('slug','ref-tres','email','eli@prueba.test','profile',
   perfil||'{"price":"100","whatsapp":"5493541000004"}','ref','ELIPRUEBA'));
 assert r->>'referral_code' is null,'sin autorreferido';
 assert private.listing_code('DUENIO@prueba.test',null)='ELIPRUEBA','reconoce por mail';
 assert private.listing_code(null,'+54 9 3541 00-0002')='ELIPRUEBA','reconoce por WhatsApp';
 assert private.listing_code('nadie@prueba.test','+5493541999999') is null,'sin coincidencia';
 -- WhatsApp: el código del primer mensaje queda en el lead y pasa al aviso.
 declare lid uuid;
 begin
  insert into public.leads(whatsapp,origen) values('+5493541000005','anuncio') returning id into lid;
  insert into public.lead_mensajes(lead_id,direccion,autor,texto) values(lid,'in','lead','Quiero publicar mi alojamiento gratis. Código de recomendación: ELIPRUEBA');
  assert (select codigo_referido from public.leads where id=lid)='ELIPRUEBA','código por WhatsApp';
  r:=public.free_owner('create',repeat('d',64),jsonb_build_object('slug','ref-cuatro','email','wa@prueba.test','profile',
    perfil||'{"price":"100","whatsapp":"5493541000005"}'));
  assert r->>'referral_code'='ELIPRUEBA','aviso cargado por el bot';
 end;
 -- El alta toma la recomendación del directorio, aunque pase tiempo.
 update public.free_listings set created_at=now()-interval '6 months';
 declare boss uuid; pid uuid;
 begin
  boss:='20000000-0000-4000-8000-0000000000e1';
  insert into auth.users(id,email,email_confirmed_at) values(boss,'eli@prueba.test',now());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',boss,'app_metadata',jsonb_build_object('role','superadmin'))::text,true);
  pid:=(public.platform_admin('create',null,jsonb_build_object('name','Alta Ref','location','Cosquín','slug','alta-ref-prueba',
    'plan','Base','monthly','4900000','email','duenio@prueba.test',
    'units',jsonb_build_array(jsonb_build_object('unit','A','type','Cabaña','capacity',2,'price',5000000))))#>>'{}')::uuid;
  assert exists(select from public.referrals x join public.referral_codes c on c.id=x.code_id
    where x.referred_property_id=pid and c.code='ELIPRUEBA'),'asigna al contratar';
  update public.ambassadors set user_id=boss where id=aid;
  r:=public.referral_listings();
  assert jsonb_array_length(r)=2,'panel: sus avisos';
  assert exists(select from jsonb_array_elements(r) e where e->>'slug'='ref-uno' and e->>'plan'='Prueba'),'panel: plan';
  assert r::text not like '%5493541%' and r::text not like '%@prueba%','panel sin datos de contacto';
 end;
end $$;
rollback;
