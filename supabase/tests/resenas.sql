begin;
set local role service_role;
do $$
declare p uuid; g uuid; b uuid; s text; r jsonb;
begin
 select id,slug into p,s from properties where status='active' order by created_at limit 1;
 update organizations set channel_addon=true,subscription_status='active',expires_at=now()+interval '20 days'
  where id=(select organization_id from properties where id=p);
 insert into guests(property_id,name) values(p,'Lucía Pérez') returning id into g;
 insert into bookings(property_id,code,guest_id,status,check_in,check_out,total,deposit,balance)
  values(p,'RES1',g,'completed',current_date-5,current_date-2,1000,0,1000) returning id into b;
 insert into reviews(property_id,booking_id,author,stay,rating,body) values(p,b,'Lucía P.',current_date-5,5,'Hermoso');
 r:=booking_page(s)->'reviews';
 if (r->>'count')::int<>1 or r->'items'->0->>'author'<>'Lucía P.' then raise exception 'Reseñas Pro %',r; end if;
 update organizations set channel_addon=false,subscription_status='active' where id=(select organization_id from properties where id=p);
 if booking_page(s)->'reviews' <> 'null'::jsonb then raise exception 'Reseñas visibles en Base'; end if;
end $$;
rollback;

begin;
set local timezone='UTC';
do $$ begin
 if private.dia_cordoba('2027-01-01 01:00:00+00')<>date '2026-12-31'
   or private.dia_cordoba('2027-01-01 03:00:00+00')<>date '2027-01-01'
 then raise exception 'Cambio de día civil'; end if;
end $$;
-- Fijar sólo el reloj de esta prueba y restaurarlo al finalizar la transacción.
create or replace function private.dia_cordoba(instante timestamptz default current_setting('test.instante')::timestamptz)
returns date language sql stable set search_path='' as $$
 select (instante at time zone 'America/Argentina/Cordoba')::date
$$;
do $$
declare p uuid:=(select id from properties where slug='alma-calma'); g uuid; b uuid; t uuid; propietario uuid:=gen_random_uuid();
begin
 perform set_config('test.instante','2027-01-01 01:00:00+00',true);
 insert into guests(property_id,name) values(p,'Visita') returning id into g;
 insert into bookings(property_id,code,guest_id,status,check_in,check_out,total,deposit,balance)
 values(p,'VIS22',g,'confirmed','2026-12-30','2027-01-01',1000,0,1000) returning id into b;
 insert into private.visits(property_id,booking_id) values(p,b) on conflict do nothing;
 select arrival into strict t from private.visits where booking_id=b;
 if stay_summary(t,false) is null or visit_link(t)->>'kind' is distinct from 'arrival'
 then raise exception 'Visita cerrada a las 22 de Córdoba'; end if;
 insert into auth.users(id,email) values(propietario,'visita@example.test');
 insert into members(property_id,user_id,role) values(p,propietario,'owner');
 perform private.weekly();
 if not exists(select from message_log where property_id=p and delivery_key=p::text||'weekly2026-12-31visita@example.test'
    and body like '%1 salidas%') then raise exception 'Resumen semanal desfasado'; end if;
 perform set_config('test.instante','2027-01-01 03:00:00+00',true);
 if stay_summary(t,false) is not null then raise exception 'Resumen vigente el día de salida'; end if;
 begin
   perform visit_link(t);
   raise exception 'Visita vigente el día de salida';
 exception when invalid_parameter_value then null; end;
end $$;
rollback;
