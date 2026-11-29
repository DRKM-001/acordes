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

Return ONLY a JSON object with these keys:
{"title": string|null, "artist": string|null, "key": string|null, "capo": number|null, "tempo": number|null, "content": string}
Infer "key" from the chords only if it is clear (e.g. first/last chord); otherwise null. "capo" only if written on the sheet.`;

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
      max_tokens: 4096,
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

  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n").trim();

  // Pull the JSON object out even if the model wrapped it in a code fence.
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return NextResponse.json({ error: "Could not read the sheet", raw: text.slice(0, 500) }, { status: 422 });
  try {
    const parsed = JSON.parse(match[0]) as {
      title?: string | null; artist?: string | null; key?: string | null; capo?: number | null; tempo?: number | null; content?: string;
    };
    return NextResponse.json({
      title: parsed.title ?? null,
      artist: parsed.artist ?? null,
      key: parsed.key ?? null,
      capo: typeof parsed.capo === "number" ? parsed.capo : null,
      tempo: typeof parsed.tempo === "number" ? parsed.tempo : null,
      content: String(parsed.content ?? "").trim(),
    });
  } catch {
    return NextResponse.json({ error: "Could not read the sheet", raw: text.slice(0, 500) }, { status: 422 });
  }
}
