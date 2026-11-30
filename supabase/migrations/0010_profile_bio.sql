-- Short public bio shown on org member lists ("Bass · Tierra Santa").
alter table public.profiles add column if not exists bio text check (char_length(bio) <= 160);
