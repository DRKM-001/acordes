-- Adding, removing, reordering or re-keying songs counts as editing the set list.
create or replace function public.touch_setlist() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.setlists set updated_at = now()
   where id = coalesce(new.setlist_id, old.setlist_id);
  return null;
end $$;

drop trigger if exists setlist_songs_touch on public.setlist_songs;
create trigger setlist_songs_touch
  after insert or update or delete on public.setlist_songs
  for each row execute function public.touch_setlist();
