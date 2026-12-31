begin;
insert into auth.users(id) values('40000000-0000-4000-8000-000000000001'),('40000000-0000-4000-8000-000000000002');
insert into members(property_id,user_id,role)
  select id,'40000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
update properties set whatsapp='0353 15-413-0000' where slug='alma-calma';
select public.offer_owner('create',repeat('a',64),jsonb_build_object('consent',true,'name','Suelta',
  'locality','Agua de Oro','whatsapp','+5493534130000','channel','web','dates',jsonb_build_array(
  jsonb_build_object('from',current_date+250,'to',current_date+252,'normal',90000,'price',1000))));
set local role authenticated;
do $$
declare p uuid; typ uuid; target uuid; normal bigint; d date:=current_date+250;
begin
  perform set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000001"}',true);
  p:=(panel_properties()#>>'{0,id}')::uuid;
  typ:=(panel_offers(p)#>>'{types,0,id}')::uuid;
  normal:=(quote_manual(p,d,d+2,1)#>>'{0,lodging}')::bigint;
  target:=(panel_offers_loose(p)#>>'{0,id}')::uuid;
  if target is null then raise exception 'No detectó la oferta suelta'; end if;
  perform panel_offer_claim(p,target,typ);
  if (quote_manual(p,d,d+2,1)#>>'{0,lodging}')::bigint<>normal then raise exception 'Aplicó sin aprobar'; end if;
  begin
    perform offer_claim_decide(target,true);
    raise exception 'El dueño se aprobó solo';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000002","app_metadata":{"role":"superadmin"}}',true);
  if jsonb_array_length(offer_claims())<>1 then raise exception 'Falta el pedido'; end if;
  perform offer_claim_decide(target,true);
  perform set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000001"}',true);
  if jsonb_array_length(panel_offers(p)->'offers')<>1 or jsonb_array_length(panel_offers_loose(p))<>0
    then raise exception 'No quedó vinculada'; end if;
  perform panel_offer_publish(p,typ,d,d+2,90000,2000,'+5493534130000');
  if jsonb_array_length(panel_offers(p)->'offers')<>1 then raise exception 'No reemplazó'; end if;
end $$;
rollback;
