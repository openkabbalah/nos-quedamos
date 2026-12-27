-- 1) Un "No" suelto que contesta a una pregunta de Fer no es un pedido de baja.
-- 2) El alta guarda el mail en minúsculas (lo exige team_invites).
do $$
declare def text; viejo text;
begin
  def := pg_get_functiondef('public.wa_ingreso(jsonb)'::regprocedure);
  viejo := $v$if autor_msg='lead' and (x->>'stop')::boolean and not ($v$;
  if position(viejo in def)=0 then raise exception 'wa_ingreso cambió'; end if;
  def := replace(def, viejo, $n$if autor_msg='lead' and (x->>'stop')::boolean and not (
     lower(trim(x->>'text')) ~ '^no[.! ]*$' and (
       select h.autor from public.lead_mensajes h where h.lead_id=l.id and h.direccion='out'
       order by h.created_at desc, h.id desc limit 1
     ) is not distinct from 'fer'
   ) and not ($n$);
  execute def;

  def := pg_get_functiondef('private.bot_alta(public.leads,jsonb)'::regprocedure);
  if position('lower(trim(l.email))' in def)=0 then
    if position('values(p,l.email,''owner'')' in def)=0 then raise exception 'bot_alta cambió'; end if;
    def := replace(def,'values(p,l.email,''owner'')','values(p,lower(trim(l.email)),''owner'')');
    def := replace(def,'start_trial(p,l.email,false)','start_trial(p,lower(trim(l.email)),false)');
    execute def;
  end if;
end $$;
