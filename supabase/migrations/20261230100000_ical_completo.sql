-- Validar todo el documento antes de reemplazar el inventario. Un arreglo vacío
-- representa un calendario válido, NULL indica que no se puede confiar en el lote.
create function private.ical_events(body text) returns text[]
language plpgsql immutable strict set search_path='' as $$
declare
  eventos text[]:='{}'; pila text[]:='{}'; linea text; clave text; valor text;
  nivel int; cerrado boolean:=false; ev text; uid text; inicio date; fin date;
begin
  if length(body)>2000000 then return null; end if;
  body:=regexp_replace(body,E'\\r?\\n[ \\t]','','g');
  foreach linea in array string_to_array(replace(body,chr(13)||chr(10),chr(10)),chr(10)) loop
    if linea='' then continue; end if;
    if cerrado or linea !~ '^[A-Za-z0-9-]+[;:]' or strpos(linea,':')=0 or strpos(linea,chr(13))>0 then return null; end if;
    nivel:=cardinality(pila);
    clave:=upper(split_part(split_part(linea,':',1),';',1));
    valor:=substr(linea,strpos(linea,':')+1);
    if clave='BEGIN' then
      valor:=upper(valor);
      if linea !~* '^BEGIN:[A-Z0-9-]+$' or nivel>=16 or
         (nivel=0)<>(valor='VCALENDAR') or (valor='VEVENT' and nivel<>1) then return null; end if;
      pila:=array_append(pila,valor);
      if valor='VEVENT' then
        ev:=''; uid:=null; inicio:=null; fin:=null;
      end if;
    elsif clave='END' then
      if linea !~* '^END:[A-Z0-9-]+$' or nivel=0 or pila[nivel]<>upper(valor) then return null; end if;
      if pila[nivel]='VEVENT' then
        if uid is null or inicio is null or fin is null or fin<=inicio then return null; end if;
        eventos:=array_append(eventos,ev);
      end if;
      pila:=pila[1:nivel-1];
      cerrado:=nivel=1;
    elsif nivel=0 then return null;
    elsif nivel=1 and clave in ('UID','DTSTART','DTEND') then return null;
    elsif nivel=2 and pila[2]='VEVENT' then
      if clave='UID' then
        if uid is not null or valor !~ '[^[:space:]]' or valor ~ '[<>[:cntrl:]]' then return null; end if;
        uid:=valor;
      elsif clave in ('DTSTART','DTEND') then
        if valor !~ '^[0-9]{8}(T([01][0-9]|2[0-3])[0-5][0-9][0-5][0-9]Z?)?$' then return null; end if;
        if clave='DTSTART' and inicio is null then inicio:=left(valor,8)::date;
        elsif clave='DTEND' and fin is null then fin:=left(valor,8)::date;
        else return null; end if;
      end if;
      if clave in ('UID','DTSTART','DTEND','SUMMARY','DESCRIPTION') then
        ev:=ev||clave||':'||valor||chr(10);
      end if;
    end if;
  end loop;
  if cerrado and cardinality(pila)=0 then return eventos; end if;
  return null;
exception when datetime_field_overflow or invalid_datetime_format then return null;
end $$;
revoke all on function private.ical_events(text) from public,anon,authenticated,service_role;

create or replace function private.ical_apply(f uuid,body text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  eventos text[]; feed public.ical_feeds; ev text; d1 date; d2 date; uid text; n int:=0; clash jsonb:='[]';
  today date:=(now() at time zone 'America/Argentina/Cordoba')::date;
  label text; titulo text; detalle text; enlace text; telefono text; clase text;
begin
  select * into strict feed from public.ical_feeds where id=f for update;
  eventos:=private.ical_events(body);
  if eventos is null then
    update public.ical_feeds set error='El calendario está incompleto, es inválido o supera los 2 millones de caracteres. Se conservó la última sincronización válida.',requested_at=null,request_id=null where id=f;
    return jsonb_build_object('error',true);
  end if;
  label:=case feed.source when 'airbnb' then 'Airbnb' when 'booking' then 'Booking' else 'Calendario externo' end;
  delete from public.blocks where feed_id=f;
  foreach ev in array eventos loop
    d1:=substring(ev from '(?n)^DTSTART:([0-9]{8})')::date;
    d2:=substring(ev from '(?n)^DTEND:([0-9]{8})')::date;
    uid:=substring(ev from '(?n)^UID:([^\n]+)');
    continue when d2<=today or d1>today+730;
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
