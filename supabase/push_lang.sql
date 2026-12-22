-- =====================================================================
-- Asalat Orders — notifications in each user's own language (decision of 22/12)
-- Run AFTER push.sql (re-runnable; if push.sql is run again, run this one again). Replaces ONE function, changes no data.
-- push_targets also gives, for each device, the interface language of its user (users/<uid>.prefs.lang, «ar» when none).
-- The texts are in the Edge Function (supabase/functions/push-send/index.ts); an older one ignores the new field.
-- =====================================================================
create or replace function public.push_targets(p_secret text, p_path text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c record; n jsonb; tos uuid[];
begin
  select * into c from public.push_cfg where id = 1;
  if c.secret is null or p_secret is distinct from c.secret then raise exception 'forbidden'; end if;
  select data into n from public.docs where path = p_path and col = 'fnotes';
  if n is null then return jsonb_build_object('subs','[]'::jsonb); end if;
  if n->>'to' = 'mgr' then tos := array(select uid from public.profiles where role = 'manager' and status = 'active');
  else tos := array[(n->>'to')::uuid]; end if;
  -- kinds turned off: the manager's own choice (users/<uid>); for a worker, the manager's choice for him (meta/staff, decision of 09/12)
  tos := array(select t from unnest(tos) t where not exists(select 1 from public.docs u, public.profiles p where p.uid = t and p.role = 'manager'
             and u.path = 'users/' || t and coalesce(u.data->'pushOff','[]'::jsonb) ? (n->>'k'))
           and not exists(select 1 from public.profiles p, public.docs s, jsonb_array_elements(coalesce(s.data->'workers','[]'::jsonb)) w
             where p.uid = t and p.role <> 'manager' and s.path = 'meta/staff' and w->>'id' = p.worker_id and coalesce(w->'pushOff','[]'::jsonb) ? (n->>'k')));
  return jsonb_build_object('note', n, 'id', split_part(p_path,'/',2),
    'vapid', jsonb_build_object('public', c.vapid_public, 'private', c.vapid_private, 'subject', c.subject),
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                        'lang', coalesce(nullif((select u.data->'prefs'->>'lang' from public.docs u where u.path = 'users/' || s.uid::text), ''), 'ar')))
                      from public.push_subs s where s.uid = any(tos)), '[]'::jsonb));
end $$;
revoke all on function public.push_targets(text, text) from public, anon, authenticated;
do $$ begin
  grant execute on function public.push_targets(text, text) to service_role;
exception when undefined_object then null; end $$;
select 'push_lang ready' as result;
