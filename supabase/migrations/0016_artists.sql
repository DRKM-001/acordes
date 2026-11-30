-- Artist profiles: an organization can be a group (band, church) or an artist.
alter table public.organizations
  add column if not exists kind text not null default 'group';
alter table public.organizations drop constraint if exists organizations_kind_check;
alter table public.organizations
  add constraint organizations_kind_check check (kind in ('group', 'artist'));

-- Tighten song visibility: a private song used in a set list / event is readable only by
-- people who can see that set list / event (before: by anyone, once it was in any list).
drop policy if exists "songs: read" on public.songs;
create policy "songs: read" on public.songs
  for select using (
    is_public
    or created_by = auth.uid()
    or (org_id is not null and public.is_org_member(org_id))
    or exists (
      select 1 from public.setlist_songs ss
      join public.setlists s on s.id = ss.setlist_id
      where ss.song_id = songs.id
        and (s.is_public or public.is_org_member(s.org_id))
    )
    or exists (
      select 1 from public.event_items ei
      join public.events e on e.id = ei.event_id
      where ei.song_id = songs.id
        and (e.is_public or public.is_org_member(e.org_id))
    )
  );
