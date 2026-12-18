alter table public.blocks
  add column summary text check(length(summary)<=250 and summary !~ '[<>[:cntrl:]]'),
  add column reservation_url text,
  add column phone_last4 text check(phone_last4 ~ '^[0-9]{4}$'),
  add column kind text not null default 'desconocido' check(kind in ('reserva','bloqueo','desconocido')),
  -- La ocupación existente recorta las estadías en curso a hoy. Conservar la llegada real.
  add column ical_start date;

-- No archivar enlaces de reserva ni datos de contacto en cada reemplazo de bloques.
create function private.audit_block() returns trigger language plpgsql security definer set search_path='' as $$
declare omit text[]:=array['summary','reservation_url','phone_last4'];
begin
  insert into public.audit_log(property_id,actor_id,action,entity,entity_id,before_data,after_data)
    values(coalesce(new.property_id,old.property_id),auth.uid(),tg_op,tg_table_name,
      coalesce(new.id,old.id),to_jsonb(old)-omit,to_jsonb(new)-omit);
  return null;
end $$;
revoke all on function private.audit_block() from public,anon,authenticated;
create or replace trigger audit_block after insert or update or delete on public.blocks
  for each row execute function private.audit_block();

-- ical_feed_apply (manual) e ical_tick (automático) delegan en esta misma función.
create or replace function private.ical_apply(f uuid,body text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  feed public.ical_feeds; ev text; d1 date; d2 date; uid text; n int:=0; clash jsonb:='[]';
  today date:=(now() at time zone 'America/Argentina/Cordoba')::date;
  label text; titulo text; detalle text; enlace text; telefono text; clase text;
begin
  select * into strict feed from public.ical_feeds where id=f for update;
  if body is null or body !~ 'BEGIN:VCALENDAR' then
    update public.ical_feeds set error='El enlace no devolvió un calendario válido',requested_at=null,request_id=null where id=f;
    return jsonb_build_object('error',true);
  end if;
  label:=case feed.source when 'airbnb' then 'Airbnb' when 'booking' then 'Booking' else 'Calendario externo' end;
  body:=regexp_replace(body,E'\\r?\\n[ \\t]','','g');
  delete from public.blocks where feed_id=f;
  for ev in select m[1] from regexp_matches(body,'BEGIN:VEVENT(.*?)END:VEVENT','g') m loop
    d1:=to_date(substring(ev from 'DTSTART[^:\r\n]*:(\d{8})'),'YYYYMMDD');
    d2:=coalesce(to_date(substring(ev from 'DTEND[^:\r\n]*:(\d{8})'),'YYYYMMDD'),d1+1);
    uid:=substring(ev from 'UID:([^\r\n]*)');
    continue when d1 is null or d2<=d1 or d2<=today or d1>today+730;
    if uid ~ '[<>]' then uid:=null; end if;
    titulo:=nullif(trim(substring(ev from '(?in)^SUMMARY(?:;[^:\r\n]*)?:([^\r\n]*)')),'');
    if titulo ~ '[<>[:cntrl:]]' then titulo:=null; end if;
    clase:=case
      when feed.source in ('airbnb','booking') and lower(titulo)='reserved' then 'reserva'
      when feed.source='airbnb' and lower(titulo) in ('airbnb (not available)','not available') then 'bloqueo'
      else 'desconocido' end;
    detalle:=substring(ev from '(?in)^DESCRIPTION(?:;[^:\r\n]*)?:([^\r\n]*)');
    detalle:=replace(replace(detalle,E'\\n',chr(10)),E'\\N',chr(10));
    enlace:=null;
    telefono:=null;
    if feed.source in ('airbnb','booking') and detalle !~ '[<>]' then
      telefono:=substring(detalle from '(?in)^[ \t]*Phone Number \(Last 4 Digits\):[ \t]*([0-9]{4})[ \t]*$');
      enlace:=substring(detalle from '(?in)^[ \t]*Reservation URL:[ \t]*(https://[^[:space:]]+)[ \t]*$');
      -- Exigir el host completo antes de la barra. Sin credenciales, puertos, HTML ni escapes.
      if length(enlace)>2000 or enlace !~* ('^https://([a-z0-9-]+\.)*'||feed.source||'\.com/[a-z0-9_./?=&~-]+$') then
        enlace:=null;
      end if;
    end if;
    begin
      insert into public.blocks(property_id,unit_id,check_in,check_out,reason,origin,feed_id,external_uid,
        summary,reservation_url,phone_last4,kind,ical_start)
        values(feed.property_id,feed.unit_id,greatest(d1,today),d2,label,'ical',f,uid,
          left(titulo,250),enlace,telefono,clase,d1);
      n:=n+1;
    exception when exclusion_violation then
      clash:=clash||jsonb_build_object('start',greatest(d1,today),'end',d2);
    end;
  end loop;
  update public.ical_feeds set synced_at=now(),error=null,events=n,conflicts=clash,requested_at=null,request_id=null where id=f;
  return jsonb_build_object('events',n,'conflicts',clash);
end $$;

create or replace function public.panel_window(p uuid,d1 date,d2 date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.require_calendar(p);
  if d2<=d1 or d2-d1>124 then raise invalid_parameter_value; end if;
  return jsonb_build_object(
    'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'capacity',t.capacity)
      order by t.name) from public.unit_types t where t.property_id=p),'[]'),
    'units',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,
      'type',u.unit_type_id,'cleaning',u.cleaning_status) order by u.sort_order,u.name)
      from public.units u where u.property_id=p),'[]'),
    'rates',coalesce((select jsonb_object_agg(type_id::text||day::text,jsonb_build_object(
      'price',price::text,'min',minimum,'closed',closed,'noArrival',no_arrival,'noDeparture',no_departure))
      from private.panel_days(p,d1,d2-1)),'{}'),
    'holidays',coalesce((select jsonb_object_agg(day,name) from public.holidays
      where property_id=p and day>=d1 and day<d2),'{}'),
    'blocks',coalesce((select jsonb_agg(jsonb_build_object('id',o.source_id,'unit',o.unit_id,
      'start',o.check_in,'end',o.check_out,'reason',coalesce(b.reason,'En pago'),'kind',o.source,
      'ical',case when b.origin='ical' then jsonb_build_object(
        'source',coalesce(f.source,'otro'),'kind',b.kind,'start',coalesce(b.ical_start,b.check_in),
        'summary',b.summary,'reservationUrl',b.reservation_url,'phoneLast4',b.phone_last4,
        'syncedAt',f.synced_at) end))
      from private.occupancy o left join public.blocks b on o.source='blocks' and b.id=o.source_id and b.property_id=p
      left join public.ical_feeds f on f.id=b.feed_id and f.property_id=p and f.unit_id=o.unit_id
      where o.property_id=p and o.source in ('blocks','holds') and o.check_in<d2 and o.check_out>d1
      and (o.expires_at is null or o.expires_at>statement_timestamp())),'[]'),
    'bookings',coalesce((select jsonb_agg(jsonb_build_object(
      'id',b.id,'version',b.version,'unit',bu.unit_id,'start',b.check_in,'end',b.check_out,
      'status',b.status,'channel',b.channel,'name',coalesce(g.name,b.code),'code',b.code,
      'depositPaid',a.paid>=b.deposit,'due',b.total>a.paid,'checked',b.status in ('in_house','completed'),
      'total',b.total::text) order by b.check_in,b.code)
      from public.bookings b join public.booking_units bu on bu.booking_id=b.id
      left join public.guests g on g.id=b.guest_id
      cross join lateral (select coalesce(sum(amount),0) paid from public.payments
        where property_id=p and booking_id=b.id and status in ('paid','approved')) a
      where b.property_id=p and b.check_in<d2 and b.check_out>d1
        and b.status not in ('in_payment','expired')),'[]'));
end;
$$;
