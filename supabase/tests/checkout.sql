begin;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

do $$
declare
  p uuid := '10000000-0000-4000-8000-000000000001';
  d date := (now() at time zone 'America/Argentina/Cordoba')::date + 40;
  x uuid := gen_random_uuid();
  slot uuid := gen_random_uuid();
  contact jsonb := '{"name":"Prueba","email":"prueba@example.test","phone":"+5491100000000"}';
  payload jsonb;
  opt jsonb;
  h jsonb;
  bid uuid;
  expired_token uuid;
begin
  update public.properties set hold_minutes=8, bank_details='{"alias":"prueba"}',
    whatsapp='5490000000000' where id=p;
  if public.booking_page('alma-calma') ?| array['alias','bank_details','cbu'] then
    raise exception 'Datos bancarios expuestos antes del pago';
  end if;
  insert into public.coupons(property_id,code,max_uses,amount) values(p,'ULTIMO',1,10000);
  insert into public.extras(property_id,id,name,kind,price) values(p,x,'Visita','slot',500000);
  insert into public.extra_slots(property_id,id,extra_id,starts_at,capacity)
    values(p,slot,x,(d+time '12:00') at time zone 'America/Argentina/Cordoba',1);
  payload:=jsonb_build_object('propertyId',p,'checkIn',d,'checkOut',d+2,
    'adults',3,'children',2,'babies',1,'pets',0,'coupon','ULTIMO',
    'extras',jsonb_build_array(jsonb_build_object('id',x,'slotId',slot,'quantity',1)));
  opt:=public.booking_options(payload)->0;
  h:=public.begin_checkout(payload,opt->>'ref',contact);
  expired_token:=(h->>'token')::uuid;
  select id into strict bid from public.bookings where code=h->>'code';
  if (select count(*) from public.holds where booking_id=bid)<>2
     or (h->>'expiresAt')::timestamptz not between now()+interval '7 minutes' and now()+interval '9 minutes'
     or (select occupied from public.extra_slots where id=slot)<>1
     or (select uses from public.coupons where property_id=p and code='ULTIMO')<>1
     then raise exception 'Reserva temporal incompleta'; end if;

  update public.holds set expires_at=now()-interval '1 second' where booking_id=bid;
  perform public.expire_holds();
  perform public.expire_holds();
  if not exists(select from public.bookings where id=bid and status='expired')
    or exists(select from public.holds where booking_id=bid)
    or (select occupied from public.extra_slots where id=slot)<>0
    or (select uses from public.coupons where property_id=p and code='ULTIMO')<>0
    then raise exception 'Recursos no liberados'; end if;
  begin
    perform public.finish_checkout(expired_token,'whatsapp');
    raise exception 'Se aceptó un pago tardío';
  exception when raise_exception then
    if sqlerrm <> 'El bloqueo venció' then raise; end if;
  end;
  h:=public.begin_checkout(payload,opt->>'ref',contact);
  perform public.finish_checkout((h->>'token')::uuid,'transfer','recibo.pdf');
  perform public.finish_checkout((h->>'token')::uuid,'transfer','recibo.pdf');
  select id into strict bid from public.bookings where code=h->>'code' and status='pending';
  if (select count(*) from public.payments where booking_id=bid)<>1
    or (select count(*) from public.booking_units where booking_id=bid and status='pending')<>2
    or exists(select from public.holds where booking_id=bid)
    then raise exception 'Conversión incorrecta del hold'; end if;
end;
$$;
rollback;

begin;
do $$
declare
 p uuid:=(select id from properties where slug='alma-calma');
 req jsonb:=jsonb_build_object('propertyId',p,'checkIn','2099-02-01','checkOut','2099-02-03',
 'adults',2,'children',0,'babies',0,'pets',0,'extras','[]'::jsonb);
 ref text;
begin
 update properties set status='demo',demo_token=gen_random_uuid(),whatsapp='5490000000000' where id=p;
 ref:=booking_options(req)->0->>'ref';
 if ref is null then raise exception 'La demo debe poder cotizar'; end if;
 update properties set status='draft',demo_token=null where id=p;
 begin
   perform begin_checkout(req,ref,'{"name":"Prueba","email":"test@example.test","phone":"+5491100000000"}');
   raise exception 'Borrador tomó inventario';
 exception when insufficient_privilege then null; end;
end $$;
rollback;

begin;
do $$
declare p uuid:='10000000-0000-4000-8000-000000000001';
 d date:='2099-05-01'; q jsonb; dias jsonb; req jsonb:=jsonb_build_object(
 'propertyId',p,'checkIn',d,'checkOut',d+5,'adults',2,'children',0,'babies',0,'pets',0,'extras','[]'::jsonb);
begin
 insert into public.promotions(property_id,name,kind,conditions,percent)
 values(p,'Cinco noches','long_stay','{"min_nights":5}',10);
 q:=public.booking_options(req)->0;
 assert q->>'comparison' is null and q#>>'{savings,before}'='40000000';
 assert q#>>'{savings,amount}'='4000000' and q->>'total'='36000000';
 dias:=public.booking_dates(p,d,d);
 assert not (dias->'offers' ? (d+4)::text) and dias->'offers' ? (d+5)::text;
 update public.properties set platform_markup=15,platform_confirmed=true where id=p;
 q:=public.booking_options(req)->0;
 assert q#>>'{comparison,total}'='41400000' and q#>>'{comparison,amount}'='5400000';
 assert q->>'ref'=public.booking_options_before_savings(req)#>>'{0,ref}';
end $$;
rollback;
