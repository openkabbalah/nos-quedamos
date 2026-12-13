begin;
set local role service_role;
do $$
declare
 p uuid; u uuid; f uuid; t uuid; r jsonb;
 d text:=to_char(current_date+20,'YYYYMMDD'); e text:=to_char(current_date+23,'YYYYMMDD');
begin
 select a.id into p from properties a where a.status='active' order by a.created_at limit 1;
 select id,ical_token into u,t from units where property_id=p order by sort_order,name limit 1;
 update organizations set channel_addon=false,subscription_status='active',expires_at=now()+interval '20 days'
  where id=(select organization_id from properties where id=p);
 update properties set template='galeria' where id=p;
 r:=booking_page((select slug from properties where id=p));
 if r->>'template'<>'clasica' or (r->>'pro')::boolean or ical_export(t) is not null then raise exception 'Base sin Pro'; end if;
 update organizations set channel_addon=true where id=(select organization_id from properties where id=p);
 r:=booking_page((select slug from properties where id=p));
 if r->>'template'<>'galeria' or jsonb_array_length(r->'types')=0 or r->'types'->0->>'name' is null then raise exception 'Pro'; end if;
 insert into ical_feeds(property_id,unit_id,source,url) values(p,u,'airbnb','https://example.test/a.ics') returning id into f;
 r:=ical_feed_apply(f,'BEGIN:VCALENDAR'||chr(13)||chr(10)||'BEGIN:VEVENT'||chr(10)||'DTSTART;VALUE=DATE:'||d||chr(10)||
   'DTEND;VALUE=DATE:'||e||chr(10)||'UID:abc'||chr(10)||' def'||chr(10)||'END:VEVENT'||chr(10)||'END:VCALENDAR');
 if (r->>'events')::int<>1 or not exists(select from blocks where feed_id=f and external_uid='abcdef') then raise exception 'Importación %',r; end if;
 if not ical_export(t)->'events' @> jsonb_build_array(jsonb_build_object('start',current_date+20)) then raise exception 'Exportación'; end if;
 r:=ical_feed_apply(f,'BEGIN:VCALENDAR'||chr(10)||'END:VCALENDAR');
 if exists(select from blocks where feed_id=f) then raise exception 'Cancelación'; end if;
end $$;
reset role;
do $$ begin
 if private.plan_price(true,true)<>5900000 or private.plan_price(false,true)<>7900000 then raise exception 'Precios'; end if;
end $$;
rollback;
