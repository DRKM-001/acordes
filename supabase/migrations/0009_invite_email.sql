-- Email invites are single-recipient: record the address so they are not listed as shareable links.
alter table public.org_invites add column if not exists email text;

-- Org avatars: stored in the avatars bucket under org-<org id>/, writable by that org's admins.
drop policy if exists "avatars: org admin write" on storage.objects;
create policy "avatars: org admin write" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] like 'org-%'
    and public.is_org_admin(substring((storage.foldername(name))[1] from 5)::uuid)
  );
drop policy if exists "avatars: org admin update" on storage.objects;
create policy "avatars: org admin update" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] like 'org-%'
    and public.is_org_admin(substring((storage.foldername(name))[1] from 5)::uuid)
  );
drop policy if exists "avatars: org admin delete" on storage.objects;
create policy "avatars: org admin delete" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] like 'org-%'
    and public.is_org_admin(substring((storage.foldername(name))[1] from 5)::uuid)
  );
