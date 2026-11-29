import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5";

const SYSTEM = `You complete the metadata of a song from its chord sheet text. You are given the title, artist (may be empty) and the chord/lyric text (chords in [brackets], "# " section headings).

Return ONLY a JSON object, no prose:
{"title": string|null, "artist": string|null, "key": string|null, "capo": number|null, "tempo": number|null, "tags": string[], "scripture": string|null, "ccli": string|null, "inferred": string[]}

Rules:
- "title": the song's known title if the given one is missing, all-caps, or clearly a first-line placeholder; else null.
- "artist": the original artist/author (and translator for hymns, as "Author · trad. Translator") if you know the song; null if unsure. Never invent.
- "key": infer from the chords (first/last chord, cadences); "m" for minor. Only if the given key is empty.
- "tempo": typical BPM for the known song, else null. "capo": null unless the sheet says so.
- "tags": 2–6 lowercase tags in the song's language: style (adoración, alabanza, himno…), mood (alegre, íntimo…), language (español, english), theme (gracia, espíritu santo…).
- "scripture": the main scripture reference(s) the song draws on, e.g. "Salmo 51:10–12", or null.
- "ccli": the CCLI song number only if you are confident; else null.
- "inferred": every key you filled from knowledge rather than from the given text.
- Lyrics may be all caps; that's fine, don't rewrite them.`;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey)
    return NextResponse.json(
      { error: "Not configured (missing ANTHROPIC_API_KEY)" },
      { status: 503 },
    );

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    artist?: string;
    key?: string;
    content?: string;
  } | null;
  const content = String(body?.content ?? "").trim();
  if (!content && !body?.title)
    return NextResponse.json({ error: "Nothing to read yet" }, { status: 400 });

  const userMsg = `Title: ${body?.title || "(none)"}\nArtist: ${body?.artist || "(none)"}\nKey: ${body?.key || "(none)"}\n\nSheet:\n${content.slice(0, 12000)}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM,
      messages: [{ role: "user", content: userMsg }],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return NextResponse.json(
      {
        error: `Model request failed (${res.status})`,
        detail: detail.slice(0, 300),
      },
      { status: 502 },
    );
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
  };
  const text = (data.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("\n");
  const match = text.match(/\{[\s\S]*\}/);
  if (!match)
    return NextResponse.json(
      { error: "Could not read the song" },
      { status: 422 },
    );
  try {
    const p = JSON.parse(match[0]) as Record<string, unknown>;
    const tags = Array.isArray(p.tags)
      ? p.tags
          .map((x) => String(x).trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 6)
      : [];
    return NextResponse.json({
      title: p.title ? String(p.title) : null,
      artist: p.artist ? String(p.artist) : null,
      key: p.key ? String(p.key) : null,
      capo: typeof p.capo === "number" ? p.capo : null,
      tempo: typeof p.tempo === "number" ? Math.round(p.tempo) : null,
      tags,
      content: "",
      scripture: p.scripture ? String(p.scripture) : null,
      ccli:
        p.ccli != null && String(p.ccli).trim() ? String(p.ccli).trim() : null,
      reference_url: null,
      inferred: Array.isArray(p.inferred) ? p.inferred.map(String) : [],
    });
  } catch {
    return NextResponse.json(
      { error: "Could not read the song (bad JSON)" },
      { status: 422 },
    );
  }
}
