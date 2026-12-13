-- Reseñas verificadas de huéspedes, visibles en la página (plan Pro), y vínculo con Google.
alter table public.properties add column google_place_id text check (google_place_id ~ '^[A-Za-z0-9_-]{10,300}$'),
  add column google_place_name text;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  property_id uuid not null references public.properties(id) on delete cascade,
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  author text not null,
  stay date not null,
  rating int not null check (rating between 1 and 5),
  body text check (length(body)<=2000),
  reply text check (length(reply)<=1500),
  replied_at timestamptz,
  hidden boolean not null default false
);
create index on public.reviews(property_id,created_at desc);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon,authenticated;
grant select on public.reviews to authenticated;
grant all on public.reviews to service_role;
create policy staff_read on public.reviews for select to authenticated
  using (private.staff(property_id) is not null or (select private.is_admin()));

-- Enlace para escribir la reseña en Google: el perfil elegido en el panel o el enlace manual.
create function private.google_review_url(p public.properties) returns text
language sql stable set search_path='' as $$
  select coalesce('https://search.google.com/local/writereview?placeid='||p.google_place_id,p.review_url)
$$;

-- Sin filtrar por puntaje: toda reseña se publica y a todos se les ofrece Google
-- (Google prohíbe pedir reseñas solo a los clientes satisfechos).
create or replace function public.visit_link(t uuid,answer jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare v private.visits; b public.bookings; p public.properties; score int; who text;
begin
 select * into strict v from private.visits where t in (arrival,review) for update;
 select * into strict b from public.bookings where id=v.booking_id;
 select * into strict p from public.properties where id=v.property_id;
 if t=v.arrival and b.status='confirmed' and b.check_out>current_date then
   if answer is null then return jsonb_build_object('kind','arrival','name',p.name,'rules',p.policies,'adults',b.adults); end if;
   if answer->>'rules' is distinct from 'on' or coalesce(answer->>'signature','') not like 'data:image/png;base64,%'
     or cardinality(string_to_array(answer->>'dni',',')) is distinct from b.adults
     or coalesce(answer->>'dni','') !~ '^[0-9]{6,10}(,[0-9]{6,10})*$' or answer->>'time' is null then raise invalid_parameter_value; end if;
   insert into public.checkins(property_id,booking_id,dni,license_plate,arrival_at,accepted_rules,signature,allergies)
   values(p.id,b.id,answer->>'dni',answer->>'plate',(b.check_in+(answer->>'time')::time) at time zone 'America/Argentina/Cordoba',true,answer->>'signature',answer->>'allergies');
   update private.visits set arrival=null where booking_id=b.id;
 elsif t=v.review and v.coupon is not null and v.rating is null and b.status in ('completed','confirmed') then
   select coalesce(split_part(trim(g.name),' ',1)||coalesce(' '||left(nullif(split_part(trim(g.name),' ',2),''),1)||'.',''),'Huésped')
     into who from public.guests g where g.id=b.guest_id;
   if answer is null then return jsonb_build_object('kind','review','name',p.name,'guest',coalesce(who,'Huésped'),
     'logo',p.logo_url,'color',p.brand_color); end if;
   score:=(answer->>'rating')::int;
   if score is null or score not between 1 and 5 then raise invalid_parameter_value; end if;
   update private.visits set rating=score,feedback=left(answer->>'feedback',2000) where booking_id=b.id;
   insert into public.reviews(property_id,booking_id,author,stay,rating,body)
     values(p.id,b.id,coalesce(who,'Huésped'),b.check_in,score,nullif(left(trim(answer->>'feedback'),2000),''))
     on conflict(booking_id) do nothing;
   perform private.send(p.id,u.email,'Nueva reseña',b.code||' · '||score||'/5 · '||coalesce(answer->>'feedback',''),t::text)
    from public.members m join auth.users u on u.id=m.user_id where m.property_id=p.id and m.role='owner' and u.email is not null;
   return jsonb_build_object('url',private.google_review_url(p));
 else raise invalid_parameter_value; end if;
 return '{}'::jsonb;
end $$;
revoke execute on function public.visit_link(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.visit_link(uuid,jsonb) to service_role;

-- El enlace a la reseña va primero en el mail del día siguiente a la salida.
create or replace function private.visit_mail() returns trigger language plpgsql security definer set search_path='' as $$
declare v private.visits;
begin
 if new.event not in ('Confirmación','Recordatorio','Reseña') or new.booking_id is null or new.channel<>'email' then return new; end if;
 insert into private.visits(property_id,booking_id) values(new.property_id,new.booking_id) on conflict do nothing;
 select * into strict v from private.visits where booking_id=new.booking_id for update;
 if new.event='Reseña' then
   if v.coupon is null then
     v.coupon:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,14));
     insert into public.coupons(property_id,code,percent,max_uses,valid_until) values(new.property_id,v.coupon,10,1,current_date+180);
     update private.visits set coupon=v.coupon where booking_id=new.booking_id;
   end if;
   new.body:=new.body||E'\nDejá tu opinión en un minuto: {app}/visita/'||v.review||
     E'\nY si volvés, tenés 10% de descuento durante 180 días con el cupón '||v.coupon;
 elsif v.arrival is not null then
   new.body:=new.body||E'\nCheck-in online {app}/visita/'||v.arrival;
 end if;
 return new;
end $$;
update public.message_templates set body='Gracias por elegir {alojamiento}, {nombre}. ¿Nos contás cómo fue tu estadía? Tu opinión ayuda a otros viajeros a elegirnos.'
 where event='Reseña' and channel='email' and body='Gracias por elegir {alojamiento}, {nombre}. ¿Nos dejás tu reseña respondiendo este correo?';
create or replace function private.templates(p uuid) returns void language sql set search_path='' as $$
  insert into public.message_templates(property_id,channel,event,body)
  select p,* from (values
    ('email','Reserva recibida','Recibimos la reserva {codigo} de {nombre} en {alojamiento}, del {fecha_ingreso} al {fecha_salida}. Total {total}, seña {sena}. {transferencia}'),
    ('email','Confirmación','¡Gracias, {nombre}! Confirmamos tu reserva {codigo} en {alojamiento}. Ingreso {fecha_ingreso} a las {hora_ingreso}, salida {fecha_salida} a las {hora_salida}. Total {total}. Saldo {saldo}. Cómo llegar: {ubicacion}. {politicas}'),
    ('email','Recordatorio','Hola {nombre}, faltan 3 días para tu llegada a {alojamiento}. Te esperamos a las {hora_ingreso}. Consultanos por el check-in y los extras en {whatsapp}.'),
    ('email','Llegada','¡Te esperamos hoy a las {hora_ingreso}, {nombre}! Estamos en {ubicacion}. Escribinos al {whatsapp}.'),
    ('email','Reseña','Gracias por elegir {alojamiento}, {nombre}. ¿Nos contás cómo fue tu estadía? Tu opinión ayuda a otros viajeros a elegirnos.'),
    ('email','Cancelación','Se canceló la reserva {codigo} de {nombre}, del {fecha_ingreso} al {fecha_salida}. Política de devolución: {politicas}'),
    ('email','Transferencia declarada','{nombre} declaró la seña de {sena} para {codigo}. Verificá el ingreso en tu cuenta antes de confirmar.'),
    ('email','Devolución pendiente','Mercado Pago acreditó un pago que no pudimos aplicar a {codigo}. Revisá la operación y gestioná la devolución.'),
    ('whatsapp','Confirmación','¡Hola {nombre}! Confirmamos tu reserva {codigo} en {alojamiento} del {fecha_ingreso} al {fecha_salida}.'),
    ('whatsapp','Datos bancarios','Hola {nombre}, transferí la seña de {sena} a {banco}.'),
    ('whatsapp','Cómo llegar','Hola {nombre}, te esperamos en {ubicacion}.'),
    ('whatsapp','Check-in','Hola {nombre}, recordá que ingresás el {fecha_ingreso} a las {hora_ingreso}.'),
    ('whatsapp','Saldo pendiente','Hola {nombre}, el saldo de tu reserva {codigo} es {saldo}.'),
    ('whatsapp','Reseña','¡Gracias por visitarnos, {nombre}! ¿Nos contás cómo fue tu estadía?')
  ) t(channel,event,body) on conflict do nothing
$$;

-- Datos públicos: se suman las reseñas y el perfil de Google, solo en Pro.
create or replace function public.platform_page_data(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select public.platform_page_core(p_slug)||jsonb_build_object(
    'pro',private.is_pro(a.id),
    'template',case when private.is_pro(a.id) then a.template else 'clasica' end,
    'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'beds',t.beds,
      'photos',t.photos,'capacity',t.capacity,'description',t.description,'amenities',t.amenities,
      'price',t.base_price::text) order by t.base_price nulls last,t.name)
      from public.unit_types t where t.property_id=a.id),'[]'),
    'googlePlace',case when private.is_pro(a.id) then a.google_place_id end,
    'reviews',case when private.is_pro(a.id) then (
      select jsonb_build_object('average',round(avg(r.rating)::numeric,1),'count',count(*),
        'items',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'author',x.author,'rating',x.rating,
          'body',x.body,'reply',x.reply,'stay',to_char(x.stay,'YYYY-MM')) order by x.created_at desc)
          from (select * from public.reviews where property_id=a.id and not hidden
            order by (body is not null) desc,created_at desc limit 12) x),'[]'))
      from public.reviews r where r.property_id=a.id and not r.hidden) end)
  from public.properties a where a.slug=p_slug
$$;
revoke execute on function public.platform_page_data(text) from public,anon,authenticated,service_role;

create function public.panel_reviews(p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if private.staff(p) is distinct from 'owner' and not private.is_admin() then raise insufficient_privilege; end if;
  return (select jsonb_build_object('pro',private.is_pro(a.id),'place',a.google_place_id,'placeName',a.google_place_name,
    'reviewUrl',private.google_review_url(a),
    'average',(select round(avg(rating)::numeric,1) from public.reviews where property_id=a.id and not hidden),
    'items',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'author',r.author,'rating',r.rating,'body',r.body,
      'reply',r.reply,'stay',r.stay,'created',r.created_at) order by r.created_at desc)
      from public.reviews r where r.property_id=a.id and not r.hidden),'[]'))
    from public.properties a where a.id=p);
end $$;

create function public.panel_review_set(p uuid,op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if private.staff(p) is distinct from 'owner' then raise insufficient_privilege; end if;
  if not private.is_pro(p) then raise exception 'Función del plan Pro' using errcode='42501'; end if;
  if op='reply' then
    update public.reviews set reply=nullif(left(trim(payload->>'reply'),1500),''),replied_at=now()
      where property_id=p and id=(payload->>'id')::uuid;
    if not found then raise invalid_parameter_value; end if;
  elsif op='google' then
    update public.properties set google_place_id=nullif(payload->>'place',''),
      google_place_name=nullif(left(payload->>'name',200),'') where id=p;
  else raise invalid_parameter_value;
  end if;
  insert into public.audit_log(property_id,actor_id,action,entity,entity_id,after_data)
    values(p,auth.uid(),op,'reviews',p,payload);
  return public.panel_reviews(p);
end $$;

revoke execute on function private.google_review_url(public.properties) from public,anon,authenticated;
revoke execute on function public.panel_reviews(uuid),public.panel_review_set(uuid,text,jsonb) from public,anon;
grant execute on function public.panel_reviews(uuid),public.panel_review_set(uuid,text,jsonb) to authenticated;
