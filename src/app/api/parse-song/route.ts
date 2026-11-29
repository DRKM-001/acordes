import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5";
const MAX_IMAGES = 8;
const MAX_BYTES = 4 * 1024 * 1024; // per image, after client-side resize

const SYSTEM = `You transcribe photographed or scanned chord sheets into a compact text format.

Output format (ChordPro-style, one song):
- Put each chord in square brackets immediately before the syllable it lands on: [G]Amazing grace, how [C]sweet the [G]sound
- Lines that are section labels (Verse 1, Coro, Chorus, Bridge, Intro, Puente…) start with "# ", e.g. "# Coro"
- Keep the original language and spelling of the lyrics exactly; do not translate or "fix" them.
- If the sheet shows chords on a line above the lyrics, align each chord to the syllable beneath it.
- If a line is chords only (intro / instrumental), write the chords in brackets separated by spaces on their own line.
- Blank line between sections.
- Do not add anything that is not on the sheet. Do not add commentary.

Metadata: after transcribing, fill in what the sheet does not show if you recognise the song with confidence:
- "title": printed title; if none, the song's real title if you recognise it; otherwise the first lyric line (no chords, normal capitalisation).
- "artist": printed credit; otherwise the original artist, writer or band if you are confident (e.g. "Marcos Witt", "Hillsong en Español"). Null if unsure.
- "key": from the sheet, or inferred from the chord progression (first/last chord, cadences). Use "m" for minor (e.g. "Am").
- "capo": only if written on the sheet.
- "tempo": approximate BPM if you know the song or the sheet says so; else null.
- "tags": 2–5 short lowercase tags in the lyrics' language: language ("español"/"english"), theme (adoración, alabanza, navidad, oración…), style (lento, alegre, himno…).
- "scripture": the Bible passage the song is based on or quotes (e.g. "Salmo 23", "Isaiah 6:3"), if printed or if you are confident; else null.
- "ccli": the CCLI song number if printed on the sheet; else null (do not guess numbers).
- "reference_url": null (do not invent links).
- "inferred": the list of keys above that you filled from knowledge rather than from the sheet (e.g. ["artist","tempo","tags"]). Title first-line fallback counts as inferred.
Never invent lyrics or chords that are not on the sheet.

Return ONLY a JSON object:
{"title": string|null, "artist": string|null, "key": string|null, "capo": number|null, "tempo": number|null, "tags": string[], "content": string, "scripture": string|null, "ccli": string|null, "reference_url": null, "inferred": string[]}`;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Parsing is not configured (missing ANTHROPIC_API_KEY)" }, { status: 503 });

  const form = await req.formData();
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0).slice(0, MAX_IMAGES);
  if (!files.length) return NextResponse.json({ error: "No images" }, { status: 400 });

  const images: { type: "image"; source: { type: "base64"; media_type: string; data: string } }[] = [];
  for (const f of files) {
    if (!f.type.startsWith("image/")) return NextResponse.json({ error: `${f.name} is not an image` }, { status: 400 });
    if (f.size > MAX_BYTES) return NextResponse.json({ error: `${f.name} is too large` }, { status: 400 });
    const buf = Buffer.from(await f.arrayBuffer());
    images.push({ type: "image", source: { type: "base64", media_type: f.type, data: buf.toString("base64") } });
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            ...images,
            { type: "text", text: `These ${images.length} image(s) are pages of one song, in order. Transcribe the song.` },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return NextResponse.json({ error: `Model request failed (${res.status})`, detail: detail.slice(0, 300) }, { status: 502 });
  }

  const data = (await res.json()) as { content?: { type: string; text?: string }[]; stop_reason?: string };
  const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n").trim();

  if (data.stop_reason === "max_tokens") {
    return NextResponse.json({ error: "The sheet is too long to read in one go — try fewer pages at a time" }, { status: 422 });
  }

  // Pull the JSON object out even if the model wrapped it in a code fence.
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    // The model answered in prose (blurry photo, not a chord sheet, …) — pass its reason along.
    const why = text.replace(/\s+/g, " ").slice(0, 160);
    return NextResponse.json({ error: why ? `Could not read the sheet: ${why}` : "Could not read the sheet" }, { status: 422 });
  }
  try {
    const parsed = parseLoose(match[0]) as {
      title?: string | null; artist?: string | null; key?: string | null; capo?: number | null; tempo?: number | null;
      tags?: unknown; content?: string; inferred?: unknown; scripture?: string | null; ccli?: string | number | null;
    };
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.map((x) => String(x).trim().toLowerCase()).filter(Boolean).slice(0, 6)
      : [];
    const inferred = Array.isArray(parsed.inferred) ? parsed.inferred.map(String) : [];
    return NextResponse.json({
      title: parsed.title ?? null,
      artist: parsed.artist ?? null,
      key: parsed.key ?? null,
      capo: typeof parsed.capo === "number" ? parsed.capo : null,
      tempo: typeof parsed.tempo === "number" ? Math.round(parsed.tempo) : null,
      tags,
      content: String(parsed.content ?? "").trim(),
      scripture: parsed.scripture ? String(parsed.scripture).trim() : null,
      ccli: parsed.ccli != null && String(parsed.ccli).trim() ? String(parsed.ccli).trim() : null,
      reference_url: null,
      inferred,
    });
  } catch {
    return NextResponse.json({ error: "Could not read the sheet (bad JSON from the model) — try Read again" }, { status: 422 });
  }
}

/** JSON.parse with a fallback that escapes raw newlines/tabs inside strings (a common model slip). */
function parseLoose(src: string): unknown {
  try {
    return JSON.parse(src);
  } catch {
    let out = "";
    let inStr = false;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (inStr) {
        if (c === "\\") { out += c + (src[++i] ?? ""); continue; }
        if (c === '"') inStr = false;
        else if (c === "\n") { out += "\\n"; continue; }
        else if (c === "\t") { out += "\\t"; continue; }
        else if (c === "\r") { continue; }
      } else if (c === '"') inStr = true;
      out += c;
    }
    return JSON.parse(out);
  }
}
