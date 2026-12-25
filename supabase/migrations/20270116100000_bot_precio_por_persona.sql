-- El bot puede cargar tarifas por persona: la primera persona va en el precio base
-- y cada persona adicional suma el mismo importe.
do $$
declare def text := pg_get_functiondef('private.bot_alta(public.leads,jsonb)'::regprocedure);
  viejo text := $v$insert into public.unit_types(property_id,name,capacity,base_price)
   values(p,u->>'nombre',(u->>'capacidad')::int,(u->>'precio')::bigint*100) returning id into t;$v$;
  nuevo text := $n$insert into public.unit_types(property_id,name,capacity,base_price,included_guests,extra_guest_price)
   values(p,u->>'nombre',(u->>'capacidad')::int,(u->>'precio')::bigint*100,
     case when (u->>'porPersona')::boolean then 1 end,
     case when (u->>'porPersona')::boolean then (u->>'precio')::bigint*100 else 0 end) returning id into t;$n$;
begin
  if position(viejo in def) = 0 then raise exception 'bot_alta cambió: revisar la migración'; end if;
  execute replace(def, viejo, nuevo);
end $$;
