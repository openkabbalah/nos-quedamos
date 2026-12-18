begin;
set local request.jwt.claims='{"app_metadata":{"role":"superadmin"}}';
do $$
declare
  p uuid:=(select id from properties where slug='alma-calma');
  u uuid:=(select id from units where property_id=p and name='B1');
  f uuid; result jsonb; details jsonb; invalid text;
  d date:=(now() at time zone 'America/Argentina/Cordoba')::date;
  head text:='BEGIN:VCALENDAR'||E'\r\nBEGIN:VEVENT\r\nUID:uno\r\nDTSTART;VALUE=DATE:'||
    to_char(d-1,'YYYYMMDD')||E'\r\nDTEND:'||to_char(d+2,'YYYYMMDD')||E'\r\nSUMMARY:';
  tail text:=E'\r\nEND:VEVENT\r\nEND:VCALENDAR';
  url text:='https://www.airbnb.com/hosting/reservations/details/ABC123';
begin
  insert into ical_feeds(property_id,unit_id,source,url) values(p,u,'airbnb','https://example.test/privado') returning id into f;
  result:=ical_feed_apply(f,head||E'Reserved\r\nDESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reser\r\n vations/details/ABC123\\nPhone Number (Last 4 Digits): 0071'||tail);
  if result->>'events' is distinct from '1' or not exists(select from blocks where feed_id=f and
      summary='Reserved' and kind='reserva' and phone_last4='0071' and reservation_url=url
      and check_in=d and ical_start=d-1 and external_uid='uno') then raise exception 'Reserva de Airbnb'; end if;
  details:=panel_window(p,d,d+4)#>'{blocks,0,ical}';
  if details->>'reservationUrl' is distinct from url or details->>'source' is distinct from 'airbnb'
     or details->>'syncedAt' is null or details::text like '%privado%' then raise exception 'Detalle del panel'; end if;
  if exists(select from audit_log where entity='blocks' and after_data ? 'phone_last4') then raise exception 'Teléfono en auditoría'; end if;
  perform ical_feed_apply(f,head||'Airbnb (Not available)'||tail);
  if not exists(select from blocks where feed_id=f and kind='bloqueo' and phone_last4 is null and reservation_url is null)
    then raise exception 'Bloqueo del anfitrión'; end if;
  perform ical_feed_apply(f,head||'Reserved'||tail);
  if not exists(select from blocks where feed_id=f and kind='reserva' and phone_last4 is null and reservation_url is null)
    then raise exception 'Reserva sin descripción'; end if;
  foreach invalid in array array['http://airbnb.com/abc','https://airbnb.com.example.test/abc',
    'https://airbnb.com@exterior.test/abc','https://booking.com/abc',url||E'\\n<script>alert(1)</script>',
    'https://airbnb.com/<img>','https://airbnb.com/%3Cscript%3E'] loop
    perform ical_feed_apply(f,head||E'<b>Reserved</b>\nDESCRIPTION:Reservation URL: '||invalid||E'\\nPhone Number (Last 4 Digits): 12345'||tail);
    if not exists(select from blocks where feed_id=f and summary is null and reservation_url is null
      and phone_last4 is null and kind='desconocido') then raise exception 'Detalle no confiable'; end if;
  end loop;
  update ical_feeds set source='booking' where id=f;
  perform ical_feed_apply(f,head||E'CLOSED - Not available\nDESCRIPTION:Reservation URL: '||url||tail);
  if not exists(select from blocks where feed_id=f and kind='desconocido' and reservation_url is null and reason='Booking')
    then raise exception 'Booking no identifica el tipo'; end if;
end $$;
rollback;
