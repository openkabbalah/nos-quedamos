-- Exclusivo para PostgreSQL vacío en CI. Supabase ya provee estos objetos.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema extensions;
create schema auth;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as
  $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
create function auth.uid() returns uuid language sql stable as
  $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema auth to authenticated;
