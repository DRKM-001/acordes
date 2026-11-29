import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { semitonesBetween } from "@/lib/chords";
import { chordSheetToMidi } from "@/lib/export/midi";
import { toChordPro, toPlainText } from "@/lib/export/text";
import type { Song } from "@/lib/types";

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "song";

/** GET /songs/:id/export/:format?key=G  — format: mid | cho | txt */
export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/songs/[id]/export/[format]">,
) {
  const { id, format } = await ctx.params;
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("*")
    .eq("id", id)
    .maybeSingle<Song>();
  if (!song) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const key = req.nextUrl.searchParams.get("key");
  const semitones = key ? semitonesBetween(song.key, key) : 0;
  const name = slug(song.title) + (key ? `-${key.replace("#", "s")}` : "");

  if (format === "mid") {
    const bytes = chordSheetToMidi(song.content, semitones, {
      tempo: song.tempo,
      timeSig: song.time_sig,
      title: song.title,
    });
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "content-type": "audio/midi",
        "content-disposition": `attachment; filename="${name}.mid"`,
      },
    });
  }
  if (format === "cho") {
    return new NextResponse(toChordPro(song, semitones), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="${name}.cho"`,
      },
    });
  }
  if (format === "txt") {
    return new NextResponse(toPlainText(song, semitones), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": `attachment; filename="${name}.txt"`,
      },
    });
  }
  return NextResponse.json({ error: "Unknown format" }, { status: 400 });
}
