alter table public.properties add column review_url text;
alter table public.group_quotes add column contact text, add column arrival date, add column departure date,
 add column people int, add column detail text, add column invitation uuid unique default gen_random_uuid();
alter table public.waitlist add column invitation uuid unique default gen_random_uuid();
alter table public.checkins add column allergies text;
create table public.experience_sales(
 property_id uuid references public.properties not null,id uuid primary key default gen_random_uuid(),
 slot_id uuid not null, contact text not null,quantity int not null check(quantity>0),amount bigint not null,
 foreign key(property_id,slot_id) references public.extra_slots(property_id,id));
alter table public.experience_sales enable row level security;
revoke all on public.experience_sales from public,authenticated,anon;
grant select on public.experience_sales to authenticated;
create policy staff on public.experience_sales for select using(private.staff(property_id) in ('owner','reception') or private.is_admin());

create function public.reserve_experience(p uuid,s uuid,n int,email text) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.extra_slots set occupied=occupied+n where property_id=p and id=s and starts_at>now()
 and n>0 and occupied+n<=capacity;
 if not found then raise exception 'Sin cupo'; end if;
 insert into public.experience_sales(property_id,slot_id,contact,quantity,amount)
 select p,s,email,n,n*e.price from public.extra_slots x join public.extras e on x.extra_id=e.id where x.id=s;
end $$;
revoke execute on function public.reserve_experience(uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function public.reserve_experience(uuid,uuid,int,text) to service_role;

create table private.visits(property_id uuid references public.properties,booking_id uuid primary key references public.bookings,
 arrival uuid unique default gen_random_uuid(),review uuid unique default gen_random_uuid(),rating int check(rating between 1 and 5),feedback text,coupon text);
alter table private.visits enable row level security;

create function private.send(p uuid,email text,title text,msg text,k text) returns void language sql set search_path='' as $$
 insert into public.message_log(property_id,event,channel,recipient,sender,body,status,delivery_key)
 select p,title,'email',email,name,msg,'queued',p::text||k||email from public.properties where id=p
 on conflict(delivery_key) do nothing
$$;
create function private.visit_mail() returns trigger language plpgsql security definer set search_path='' as $$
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
   new.body:=new.body||E'\nVolvé con 10% de descuento durante 180 días. Cupón '||v.coupon||E'\n{app}/visita/'||v.review;
 elsif v.arrival is not null then
   new.body:=new.body||E'\nCheck-in online {app}/visita/'||v.arrival;
 end if;
 return new;
end $$;
create trigger visit_mail before insert on public.message_log for each row execute function private.visit_mail();

create function public.visit_link(t uuid,answer jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare v private.visits; b public.bookings; p public.properties; score int;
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
   if answer is null then return jsonb_build_object('kind','review','name',p.name); end if;
   score:=(answer->>'rating')::int;
   if score is null then raise invalid_parameter_value; end if;
   update private.visits set rating=score,feedback=answer->>'feedback' where booking_id=b.id;
   if score>=4 then return jsonb_build_object('url',p.review_url); end if;
   perform private.send(p.id,u.email,'Comentario privado',b.code||' · '||score||'/5 · '||coalesce(answer->>'feedback',''),t::text)
    from public.members m join auth.users u on u.id=m.user_id where m.property_id=p.id and m.role='owner' and u.email is not null;
 else raise invalid_parameter_value; end if;
 return '{}'::jsonb;
end $$;
revoke execute on function public.visit_link(uuid,jsonb),private.visit_mail(),private.send(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.visit_link(uuid,jsonb) to service_role;

create function private.changes() returns trigger language plpgsql security definer set search_path='' as $$
declare w public.waitlist;
begin
 if new.status=old.status then return null; end if;
 if new.status='completed' then
 update public.units set cleaning_status='dirty' where cleaning_status<>'out_of_service' and id in(select unit_id from public.booking_units where booking_id=new.id);
 elsif new.status='cancelled' and old.status in ('confirmed','pending') then
 select * into w from public.waitlist where property_id=new.property_id and notified_at is null
 and check_in>=new.check_in and check_out<=new.check_out and check_in>=current_date
 and guests<=(select sum(t.capacity) from public.booking_units bu join public.units u on u.id=bu.unit_id join public.unit_types t on t.id=u.unit_type_id where bu.booking_id=new.id)
 order by created_at,id limit 1 for update skip locked;
 if found then
 update public.waitlist set notified_at=now() where id=w.id;
 perform private.send(w.property_id,w.contact,'Se liberó lugar','Consultá disponibilidad durante 2 horas en {app}/espera/'||w.invitation,w.id::text);
 end if;
 end if;
 return null;
end $$;
create trigger operation_changes after update of status on public.bookings for each row execute function private.changes();

create function private.quote_mail() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='offered' and old.status='requested' then
 perform private.send(new.property_id,new.contact,'Presupuesto de grupo','Revisá y aceptá tu presupuesto en {app}/grupo/'||new.invitation,new.id::text);
 end if;
 return null;
end $$;
create trigger quote_mail after update on public.group_quotes for each row execute function private.quote_mail();

create function private.weekly() returns void language sql security definer set search_path='' as $$
 select private.send(m.property_id,u.email,'Resumen semanal',
 format('Próximos 7 días · %s llegadas · %s salidas · %s pendientes de verificación. Cobros de los últimos 7 días %s.',
 count(*) filter(where b.check_in>=current_date and b.check_in<current_date+7),
 count(*) filter(where b.check_out>=current_date and b.check_out<current_date+7),
 count(*) filter(where b.status='pending'), private.pesos((select coalesce(sum(amount),0)::bigint from public.payments where property_id=m.property_id and status in ('paid','approved') and created_at>=now()-interval '7 days'))),
 'weekly'||current_date)
 from public.members m join auth.users u on u.id=m.user_id left join public.bookings b on b.property_id=m.property_id and b.status in ('confirmed','pending','in_house')
 where m.role='owner' and u.email is not null group by m.property_id,u.email
$$;
revoke execute on function private.weekly(),private.changes(),private.quote_mail() from public,anon,authenticated;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('owner-weekly','0 11 * * 1','select private.weekly()');
 end if;
end $$;

-- Pascua gregoriana y feriados nacionales fijos y trasladables (ley 27.399).
create function private.calendar_ar(p uuid,y int) returns void language plpgsql set search_path='' as $$
declare
 a int:=y%19; b int:=y/100; c int:=y%100;
 h int:=(19*a+b-b/4-(b-(b+8)/25+1)/3+15)%30;
 l int:=(32+2*(b%4)+2*(c/4)-h-c%4)%7;
 easter date:=make_date(y,3,22)+h+l-7*((a+11*h+22*l)/451);
begin
 insert into public.holidays(property_id,day,name,long_weekend)
 select p,d,title,extract(isodow from d) in (1,5) from (
 select title,day0+case when movable then case extract(isodow from day0)
 when 2 then -1 when 3 then -2 when 4 then 4 when 5 then 3 else 0 end else 0 end d
 from (values
 (make_date(y,1,1),'Año Nuevo',false),(easter-48,'Carnaval',false),(easter-47,'Carnaval',false),
 (make_date(y,3,24),'Día de la Memoria',false),(make_date(y,4,2),'Malvinas',false),
 (easter-2,'Viernes Santo',false),(make_date(y,5,1),'Día del Trabajo',false),
 (make_date(y,5,25),'Revolución de Mayo',false),(make_date(y,6,17),'Güemes',true),
 (make_date(y,6,20),'Día de la Bandera',false),(make_date(y,7,9),'Independencia',false),
 (make_date(y,8,17),'San Martín',true),(make_date(y,10,12),'Diversidad Cultural',true),
 (make_date(y,11,20),'Soberanía Nacional',true),(make_date(y,12,8),'Inmaculada Concepción',false),
 (make_date(y,12,25),'Navidad',false)) holidays(day0,title,movable)) dates
 on conflict do nothing;
end $$;
create function private.calendar_start() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform private.calendar_ar(new.id,extract(year from current_date)::int+i) from generate_series(0,1) i;
 return null;
end $$;
create trigger calendar_start after insert on public.properties for each row execute function private.calendar_start();
select private.calendar_ar(id,extract(year from current_date)::int+i) from public.properties cross join generate_series(0,1) i;
revoke execute on function private.calendar_start(),private.calendar_ar(uuid,int) from public,anon,authenticated;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('argentina-calendar','0 5 1 1 *','select private.calendar_ar(id,extract(year from current_date)::int+1) from public.properties');
 end if;
end $$;
