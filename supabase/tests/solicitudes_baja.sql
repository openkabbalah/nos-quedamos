begin;
set local role service_role;
do $$ begin
 if solicitar_baja('Test@example.test') is null then raise exception 'No se registró'; end if;
 if solicitar_baja('test@example.test') is not null then raise exception 'Duplicada'; end if;
end $$;
set local role anon;
do $$ begin
 begin perform 1 from solicitudes_baja; raise exception 'Lectura pública'; exception when insufficient_privilege then null; end;
 begin perform solicitar_baja('otro@example.test'); raise exception 'Alta pública'; exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claims='{}';
do $$ begin
 if exists(select from solicitudes_baja) then raise exception 'Fuga'; end if;
end $$;
set local request.jwt.claims='{"app_metadata":{"role":"superadmin"}}';
do $$ begin
 update solicitudes_baja set resuelta_at=now() where email='test@example.test';
 if not found then raise exception 'Falta acceso al superadmin'; end if;
end $$;
rollback;
