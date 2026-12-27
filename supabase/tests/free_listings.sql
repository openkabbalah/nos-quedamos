begin;
do $$
declare data jsonb:='{"slug":"sol","email":"owner@example.test","profile":{"name":"Sol","whatsapp":"5491111111111","locality":"Agua","province":"Córdoba","price":"50000","capacity":3,"photos":[],"amenities":["wifi"],"pets":true}}';
 id text:=repeat('a',64); r jsonb;
begin
 assert not has_table_privilege('anon','public.free_listings','select');
 assert not has_table_privilege('authenticated','public.free_clicks','insert');
 assert not has_function_privilege('authenticated','public.free_owner(text,text,jsonb)','execute');
 for i in 1..6 loop assert free_limit('test','one'); end loop;
 assert not free_limit('other','one');
 r:=free_owner('create',id,data);
 assert r->>'status'='pendiente' and not r?'token_hash' and r->>'news_at' is null;
 assert free_owner('read',repeat('b',64),'{}') is null;
 assert free_public('sol',null) is null;
 begin
 perform free_moderate('publicado','sol',1,(r->>'updated_at')::timestamptz);
 raise exception 'Moderación sin permiso';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"app_metadata":{"role":"superadmin"}}',true);
 assert free_moderate('publicado','sol',1,(r->>'updated_at')::timestamptz)='true';
 assert free_slugs() ? 'sol';
 assert free_directory('{"zona":"cordoba","personas":3,"precio":500,"mascotas":"1","servicios":["wifi"]}',0,12)->>'total'='1';
 assert free_directory('{"precio":499}',0,12)->>'total'='0';
 assert free_directory('{}',1,12)->'items'='[]';
 assert not free_public('sol','abc')?'email';
 perform free_public('sol','abc');
 assert free_owner('read',id,'{}')->>'clicks'='1';
 assert free_owner('edit',id,data)->>'status'='pendiente';
 assert free_public('sol',null) is null;
 assert free_owner('remove',id,'{}')->>'status'='baja';
 assert free_owner('edit',id,data) is null;
end $$;
rollback;
