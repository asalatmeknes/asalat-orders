-- minimal stand-in for the Supabase platform pieces the schema relies on (local test only)
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create schema auth; create schema storage; create schema extensions;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, encrypted_password text, raw_user_meta_data jsonb default '{}', updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create publication supabase_realtime;
grant usage on schema public, storage, auth, extensions to anon, authenticated;
grant all on all tables in schema storage to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;

-- stand-ins for pg_net and the service role (notifications)
do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;
grant usage on schema public to service_role;
create schema if not exists net;
create table if not exists net.calls(id serial primary key, url text, body jsonb, headers jsonb, at timestamptz default now());
create or replace function net.http_post(url text, body jsonb, headers jsonb) returns bigint language sql as $$ insert into net.calls(url,body,headers) values (url,body,headers) returning id $$;
grant usage on schema net to anon, authenticated; grant all on all tables in schema net to anon, authenticated; grant all on all sequences in schema net to anon, authenticated;

-- 26/12: the weather: the question is kept, the test writes the answer
create table if not exists net._http_response(id bigint, status_code int, content text, created timestamptz default now());
create or replace function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.calls(url,body,headers) values (url,params,headers) returning id $$;
