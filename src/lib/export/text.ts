import { parseContent, transposeKey } from "@/lib/chords";
import type { Song } from "@/lib/types";

/** ChordPro (.cho): directives + bracket content, transposed. */
export function toChordPro(song: Song, semitones = 0): string {
  const key = transposeKey(song.key, semitones);
  const head = [
    `{title: ${song.title}}`,
    song.artist ? `{artist: ${song.artist}}` : null,
    key ? `{key: ${key}}` : null,
    song.capo ? `{capo: ${song.capo}}` : null,
    song.tempo ? `{tempo: ${song.tempo}}` : null,
    song.time_sig ? `{time: ${song.time_sig}}` : null,
    song.ccli ? `{ccli: ${song.ccli}}` : null,
    song.scripture ? `{meta: scripture ${song.scripture}}` : null,
  ].filter(Boolean);
  const body = parseContent(song.content, semitones)
    .map((ln) => {
      if (ln.kind === "blank") return "";
      if (ln.kind === "comment") return `{c: ${ln.tokens[0]?.text ?? ""}}`;
      return ln.tokens
        .map((t) => (t.chord ? `[${t.chord}]` : "") + t.text)
        .join("");
    })
    .join("\n");
  return `${head.join("\n")}\n\n${body}\n`;
}

/** Plain text, chords on the line above the lyrics — what people paste into a DAW notes track. */
export function toPlainText(song: Song, semitones = 0): string {
  const key = transposeKey(song.key, semitones);
  const meta = [
    song.artist,
    key ? `Key ${key}` : null,
    song.capo ? `Capo ${song.capo}` : null,
    song.tempo ? `${song.tempo} bpm` : null,
    song.time_sig,
  ]
    .filter(Boolean)
    .join("  ·  ");
  const out: string[] = [song.title.toUpperCase(), meta, ""];
  for (const ln of parseContent(song.content, semitones)) {
    if (ln.kind === "blank") {
      out.push("");
      continue;
    }
    if (ln.kind === "comment") {
      out.push(`[${(ln.tokens[0]?.text ?? "").toUpperCase()}]`);
      continue;
    }
    let chords = "";
    let lyric = "";
    for (const t of ln.tokens) {
      if (t.chord) {
        while (chords.length < lyric.length) chords += " ";
        chords += t.chord;
        if (t.text.length <= t.chord.length) chords += " ";
      }
      lyric += t.text;
    }
    if (chords.trim()) out.push(chords.replace(/\s+$/, ""));
    out.push(lyric.replace(/\s+$/, ""));
  }
  return out.join("\n") + "\n";
}
