# acordes

Acordes — centralized song chord repository for worship sets and community collaboration.

Anyone can browse songs and set lists. Sign in (magic link) to add or edit your own.

## Stack

- Next.js 16 (App Router) · TypeScript · Tailwind 4 · shadcn/ui
- Supabase (Postgres + Auth, row-level security)
- `next-themes` for dark / light / system mode

## Setup

1. Create a Supabase project and run `supabase/migrations/0001_init.sql` in the SQL editor.
2. In Supabase → Authentication → URL Configuration, add `http://localhost:3000/auth/callback` (and your production URL) to the redirect allow list.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. Install and run:

```bash
npm install
npm run dev
```

## Song format

Chords go in square brackets right before the syllable they land on. Lines starting with `#` are section labels.

```
# Verse 1
[G]Amazing grace, how [C]sweet the [G]sound
```

The song page has a transpose control; the key badge updates with it.

## Structure

```
src/app/            routes (songs, setlists, login, auth callback)
src/components/     chord sheet, song form, header, theme toggle, shadcn ui
src/lib/chords.ts   ChordPro-ish parser + transposer
src/lib/supabase/   browser / server / proxy clients
src/proxy.ts        session refresh + auth-gated routes
supabase/migrations schema + RLS
```
