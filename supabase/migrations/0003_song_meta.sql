-- Extra song metadata
alter table public.songs
  add column if not exists scripture     text,
  add column if not exists ccli          text,
  add column if not exists reference_url text,
  add column if not exists notes         text;
