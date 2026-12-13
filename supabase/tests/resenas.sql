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
