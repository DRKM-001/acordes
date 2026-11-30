# Post-MVP: library, catalog and versions

Status: **on hold until after MVP** (decided 2026-11-30). With few users, one shared
song pool is fine. Revisit when duplicates or unwanted songs start showing up.

## The idea

Separate *what's in the pool* from *what's in your library* (like Spotify's catalog vs. library).

1. **Mi biblioteca** — the main feed. Songs you created, saved, or that belong to your group.
2. **Grupo** — the org's shared songbook; every member sees it.
3. **Comunidad (catalog)** — every public song. Searched, never shown in your feed.

Set list picker searches in layers: biblioteca → grupo → comunidad.

## Build order

**Push 1 — the library**
- `song_saves` table (user_id, song_id) + "Guardar" bookmark on the song page.
- "Mis canciones" becomes the home list. Backfill: auto-save every existing song to its creator.
  Empty state for new users: "Explora la comunidad".
- Song picker results grouped: Tu biblioteca / Tu grupo / Comunidad.

**Push 2 — fewer duplicates, best version**
- "¿Es esta?" — matching titles appear while creating a song; tap to save instead of retyping.
- Usage counts on each song: "en N set lists · guardada por N" (from setlist_songs + song_saves).
  Use counts, not star ratings.

**Push 3 — control and categories**
- Privado / Grupo / Público selector on the song form (`is_public` + `org_id` already exist).
  Default to Grupo when the user is in one.
- Genre tag from a short fixed list + filter chips in community search.

**Later**
- Versions: group charts under one song (title + artist); "Hacer mi versión" copies a chart
  with a link to the original. (Per-musician key/capo in `song_prefs` already removes the
  need to fork just to change key.)
- Artist and album pages: an org of type "artist"; album = permanent ordered collection.
  URLs like `acordes.io/<artista>/<album>/<cancion>`. Covers RJ's case (clients upload to
  their artist page; he follows or joins).

## Risk to check before a public catalog grows

Most uploads are copyrighted lyrics + chords (worship songs included, typically licensed via
CCLI). Private group use is low risk; a public catalog of full lyrics is what sites like
Ultimate Guitar license. Leaning: group-first, public opt-in, maybe chords + short lyric
preview publicly. Get proper advice before scaling the catalog.
