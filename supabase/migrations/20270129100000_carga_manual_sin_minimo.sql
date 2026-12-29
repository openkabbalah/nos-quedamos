-- La carga manual del panel no exige la estadía mínima. La reserva online sí.
do $$
declare
  def text:=pg_get_functiondef('private.quote_types(uuid,date,date)'::regprocedure);
  rule text:='greatest(r.min_nights,s.min_nights,1) <= p_out - p_in';
begin
  if position(rule in def)=0 then raise exception 'No se encontró la regla de estadía mínima'; end if;
  execute replace(def,rule,
    '('||rule||' or current_setting(''app.sin_minimo'',true) is not distinct from ''1'')');
end $$;

create function public.quote_manual(
  p uuid, d1 date, d2 date, adults integer, kids integer default 0,
  babies integer default 0, pets integer default 0
) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform private.require_calendar(p);
  perform set_config('app.sin_minimo','1',true);
  result:=public.quote(p,d1,d2,adults,kids,babies,pets);
  perform set_config('app.sin_minimo','',true);
  return result;
end $$;

alter function public.panel_apply(uuid,jsonb) rename to panel_apply_con_minimo;
create function public.panel_apply(p uuid,cmd jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if cmd->>'action'='create' then
    perform private.require_calendar(p);
    perform set_config('app.sin_minimo','1',true);
  end if;
  result:=public.panel_apply_con_minimo(p,cmd);
  perform set_config('app.sin_minimo','',true);
  return result;
end $$;

revoke execute on function public.panel_apply_con_minimo(uuid,jsonb),public.panel_apply(uuid,jsonb),
  public.quote_manual(uuid,date,date,integer,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.panel_apply(uuid,jsonb),
  public.quote_manual(uuid,date,date,integer,integer,integer,integer) to authenticated;
