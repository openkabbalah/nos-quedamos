-- El alta por WhatsApp deja el link con el nombre del alojamiento y, si la persona
-- respondió que sí a "¿La publico?", la página queda publicada en el mismo paso.
create function private.bot_publicar(l public.leads,p uuid,d jsonb) returns void language plpgsql set search_path='' as $$
declare base text; nuevo text; n int:=1;
begin
 base:=trim(both '-' from regexp_replace(
   translate(lower(d->>'nombre'),'áàäâãéèëêíìïîóòöôõúùüûñç','aaaaaeeeeiiiiooooouuuunc'),
   '[^a-z0-9]+','-','g'));
 base:=trim(both '-' from left(base,50));
 if coalesce(base,'')<>'' then
   nuevo:=base;
   -- No pisar rutas propias del sitio ni links de otros alojamientos.
   while nuevo in ('panel','admin','auth','alojamientos','api','embajador','embajadores','espera','estado','grupo',
       'guia','ical','prueba','regalo','registro','visita','vista','privacidad','terminos','eliminar-datos',
       'alternativas-a-bamo','casos-de-exito','motor-de-reservas-cabanas-cordoba','motor-de-reservas-mercado-pago',
       'motor-de-reservas-para-cabanas','motor-de-reservas-sin-comisiones','sincronizar-airbnb-booking','demo')
     or exists(select from public.properties where slug=nuevo and id<>p) loop
     n:=n+1; nuevo:=base||'-'||n;
   end loop;
   update public.properties set slug=nuevo where id=p;
 end if;
 -- Sólo vale el sí dado al resumen que pregunta por la publicación.
 if d->>'publicar'='true' and l.bot_estado->>'publica'='true' then
   update public.properties set status='active' where id=p and status='draft';
   insert into public.lead_eventos(lead_id,tipo) values(l.id,'publicado');
 end if;
end $$;
revoke all on function private.bot_publicar(public.leads,uuid,jsonb) from public,anon,authenticated;

do $$
declare def text;
begin
 def:=pg_get_functiondef('private.bot_alta(public.leads,jsonb)'::regprocedure);
 if position(' return p;' in def)=0 then raise exception 'bot_alta cambió'; end if;
 execute replace(def,' return p;',' perform private.bot_publicar(l,p,d);'||chr(10)||' return p;');
end $$;

-- La administración de la plataforma también publica: hace la carga por el dueño.
create or replace function public.publicar_borrador(p uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if private.staff(p) is distinct from 'owner' and private.is_admin() is not true then
   raise insufficient_privilege;
 end if;
 update public.properties set status='active' where id=p and status='draft';
 if not found then raise no_data_found; end if;
 insert into public.lead_eventos(lead_id,tipo) select id,'publicado' from public.leads where property_id=p;
end $$;
