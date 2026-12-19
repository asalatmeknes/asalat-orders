-- 19/12: the client's identity card (front, back, number): read by the manager only.
-- Documents live in col «cids» (cids/<client id>), the pictures in the media bucket under «id/».
-- Restrictive policies: they narrow what the existing read policies allow, nothing else changes.
drop policy if exists docs_cids on public.docs;
create policy docs_cids on public.docs as restrictive for select to anon, authenticated
  using (col <> 'cids' or public.is_manager());
drop policy if exists media_id on storage.objects;
create policy media_id on storage.objects as restrictive for select to anon, authenticated
  using (bucket_id <> 'media' or name not like 'id/%' or public.is_manager());
