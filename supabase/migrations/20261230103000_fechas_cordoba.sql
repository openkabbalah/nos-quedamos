create function private.dia_cordoba(instante timestamptz default statement_timestamp())
returns date language sql stable set search_path='' as $$
 select (instante at time zone 'America/Argentina/Cordoba')::date
$$;
revoke all on function private.dia_cordoba(timestamptz) from public,anon,authenticated;

create or replace function public.stay_summary(link uuid, completed boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'receipt',v.receipt,'name',p.name,'rules',p.policies,'color',p.brand_color,
    'background',p.background_color,'location',p.location,'lat',p.lat,'lng',p.lng,
    'whatsapp',p.whatsapp,'start',b.check_in,'end',b.check_out,
    'arrival',to_char(p.check_in,'HH24:MI'),'departure',to_char(p.check_out,'HH24:MI'),
    'unit',(select string_agg(u.name,', ' order by u.name) from public.booking_units bu
      join public.units u on u.id=bu.unit_id and u.property_id=bu.property_id
      where bu.booking_id=b.id and bu.property_id=p.id))
  from private.visits v
  join public.bookings b on b.id=v.booking_id and b.property_id=v.property_id
  join public.properties p on p.id=b.property_id
  where b.status='confirmed' and b.check_out>private.dia_cordoba()
    and ((not completed and v.arrival=link) or
         (completed and v.receipt=link and v.arrival is null))
$$;

create or replace function public.visit_link(t uuid,answer jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare v private.visits; b public.bookings; p public.properties; score int; who text;
begin
 select * into strict v from private.visits where t in (arrival,review) for update;
 select * into strict b from public.bookings where id=v.booking_id;
 select * into strict p from public.properties where id=v.property_id;
 if t=v.arrival and b.status='confirmed' and b.check_out>private.dia_cordoba() then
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

create or replace function private.weekly() returns void language sql security definer set search_path='' as $$
 select private.send(m.property_id,u.email,'Resumen semanal',
 format('Próximos 7 días · %s llegadas · %s salidas · %s pendientes de verificación. Cobros de los últimos 7 días %s.',
 count(*) filter(where b.check_in>=private.dia_cordoba() and b.check_in<private.dia_cordoba()+7),
 count(*) filter(where b.check_out>=private.dia_cordoba() and b.check_out<private.dia_cordoba()+7),
 count(*) filter(where b.status='pending'), private.pesos((select coalesce(sum(amount),0)::bigint from public.payments where property_id=m.property_id and status in ('paid','approved') and created_at>=now()-interval '7 days'))),
 'weekly'||private.dia_cordoba())
 from public.members m join auth.users u on u.id=m.user_id left join public.bookings b on b.property_id=m.property_id and b.status in ('confirmed','pending','in_house')
 where m.role='owner' and u.email is not null group by m.property_id,u.email
$$;
