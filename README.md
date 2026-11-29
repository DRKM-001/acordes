# acordes

Acordes — centralized song chord repository for worship sets and community collaboration.

Anyone can browse songs and set lists. Sign in with email and password to add or edit your own.

## Stack

- Next.js 16 (App Router) · TypeScript · Tailwind 4 · shadcn/ui
- Supabase (Postgres + Auth, row-level security)
- `next-themes` for dark / light / system mode

## Setup

1. Create a Supabase project and run `supabase/migrations/0001_init.sql` in the SQL editor. Optionally run `supabase/seed.sql` for a few public-domain Spanish hymns (sign up first so they get an owner).
2. In Supabase → Authentication → URL Configuration, add `http://localhost:3000/auth/callback` (and your production URL) to the redirect allow list.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. Install and run:

```bash
npm install
npm run dev
```

## Reading songs from photos

In the editor you can drop photos of a chord sheet; the server sends them to Claude and fills in the song. Set `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`) as a secret — locally in `.env.local`, on Cloudflare via `npx wrangler secret put ANTHROPIC_API_KEY` or the dashboard. Without it the drop zone reports that parsing isn't configured.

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

## Deploy (Cloudflare Workers)

Uses the [OpenNext Cloudflare adapter](https://opennext.js.org/cloudflare). Config lives in `wrangler.jsonc` and `open-next.config.ts`.

**Option A — Workers Builds (git-connected, recommended)**

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → `DRKM-001/acordes`.
2. Build command: `npx opennextjs-cloudflare build` · Deploy command: `npx opennextjs-cloudflare deploy`.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as **both** build variables and runtime variables.
4. After the first deploy, add `https://<your-domain>/auth/callback` to Supabase → Authentication → URL Configuration, and set Site URL to `https://<your-domain>`.

**Option B — from your terminal**

```bash
npx wrangler login
npx wrangler secret put NEXT_PUBLIC_SUPABASE_URL
npx wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run deploy
```

`npm run preview` runs the built Worker locally in the Workers runtime.
