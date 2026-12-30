begin;
insert into auth.users(id) values('30000000-0000-4000-8000-000000000001');
insert into members(property_id,user_id,role)
  select id,'30000000-0000-4000-8000-000000000001','owner' from properties where slug='alma-calma';
set local role authenticated;
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000001"}';
do $$
declare
  p uuid:=(panel_properties()#>>'{0,id}')::uuid;
  d date:=current_date+200; typ uuid; u uuid; v jsonb;
begin
  v:=panel_offers(p); typ:=(v#>>'{types,0,id}')::uuid;
  perform panel_offer_publish(p,typ,d,d+3,90000,72000,'+5493515550101');
  perform panel_offer_publish(p,typ,d+1,d+3,90000,63000,'+5493515550101');
  v:=panel_offers(p);
  if jsonb_array_length(v->'offers')<>1 or (v#>>'{offers,0,price}')::int<>63000 or (v#>>'{offers,0,booked}')::boolean
    then raise exception 'Oferta del panel incorrecta: %', v->'offers'; end if;
  -- Al ocupar todas las unidades del tipo, la oferta deja de mostrarse.
  for u in select id from units where property_id=p and unit_type_id=typ loop
    perform panel_apply(p,jsonb_build_object('action','create','unit',u,'start',d+1,'end',d+3,
      'name','Ana','adults',1,'channel','direct'));
  end loop;
  v:=panel_offers(p);
  if not (v#>>'{offers,0,booked}')::boolean then raise exception 'No detectó la reserva'; end if;
  begin
    perform panel_offer_publish(p,typ,d+1,d+2,90000,72000,'+5493515550101');
    raise exception 'Publicó fechas ocupadas';
  exception when exclusion_violation then null;
  end;
  perform panel_offer_remove(p,(v#>>'{offers,0,id}')::uuid);
  if jsonb_array_length(panel_offers(p)->'offers')<>0 then raise exception 'No se bajó'; end if;
end $$;
reset role;
-- La oferta vale en la cotización, el calendario y la página de reservas; al bajarla vuelve el precio.
do $$
declare
  p uuid; slug text; typ uuid; d date:=current_date+230; normal bigint; q jsonb; pagina jsonb;
begin
  select id,properties.slug into strict p,slug from properties where properties.slug='alma-calma';
  set local role authenticated;
  typ:=(panel_offers(p)#>>'{types,0,id}')::uuid;
  normal:=(quote_manual(p,d,d+2,1)#>>'{0,lodging}')::bigint;
  perform panel_offer_publish(p,typ,d,d+2,90000,1000,'+5493515550101');
  reset role;
  q:=public.quote(p,d,d+2,1);
  if not exists(select from jsonb_array_elements(q) o where o#>>'{units,0,typeId}'=typ::text
      and o->>'lodging'='200000' and o->>'promotion' is null)
    then raise exception 'La cotización no usa la oferta: %', q; end if;
  if (booking_calendar(p,d)->>d::text)<>'100000' then raise exception 'El calendario no usa la oferta'; end if;
  if booking_dates(p,d,null)#>>array['offers',d::text]<>'true' then raise exception 'Falta la marca'; end if;
  pagina:=booking_page(slug);
  if pagina#>>'{offers,0,kind}'<>'dates' then raise exception 'La página no muestra la oferta'; end if;
  set local role authenticated;
  perform panel_offer_remove(p,(panel_offers(p)#>>'{offers,0,id}')::uuid);
  if (quote_manual(p,d,d+2,1)#>>'{0,lodging}')::bigint<>normal then raise exception 'No volvió el precio'; end if;
end $$;
rollback;
