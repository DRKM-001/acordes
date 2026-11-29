import { chordIntervals, parseChord, parseContent } from "@/lib/chords";

/** Minimal Standard MIDI File (format 0) writer — enough for a chord track any DAW can import. */
function vlq(n: number): number[] {
  const bytes = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    bytes.unshift((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return bytes;
}
const str = (s: string) => [...new TextEncoder().encode(s)];
const u32 = (n: number) => [
  (n >>> 24) & 255,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
];
const u16 = (n: number) => [(n >>> 8) & 255, n & 255];

export type MidiOptions = {
  tempo?: number | null;
  timeSig?: string | null;
  title?: string;
  beatsPerChord?: number;
};

/**
 * Every chord in the sheet becomes a block chord (bass note low, triad/7th around middle C),
 * one bar per chord, at the song's tempo. "# Section" lines become markers so the DAW shows the arrangement.
 */
export function chordSheetToMidi(
  content: string,
  semitones: number,
  opts: MidiOptions = {},
): Uint8Array {
  const PPQ = 480;
  const bpm = Math.min(300, Math.max(30, Math.round(opts.tempo ?? 80)));
  const [num, den] = (opts.timeSig ?? "4/4")
    .split("/")
    .map((x) => parseInt(x, 10));
  const beatsPerBar = Number.isFinite(num) && num > 0 ? num : 4;
  const denom = Number.isFinite(den) && den > 0 ? den : 4;
  const beatTicks = PPQ * (4 / denom);
  const barTicks = Math.round(beatTicks * (opts.beatsPerChord ?? beatsPerBar));

  const events: { tick: number; bytes: number[] }[] = [];
  let tick = 0;
  const title = str(opts.title ?? "acordes");
  events.push({ tick: 0, bytes: [0xff, 0x03, ...vlq(title.length), ...title] });
  const mpq = Math.round(60_000_000 / bpm);
  events.push({
    tick: 0,
    bytes: [0xff, 0x51, 0x03, (mpq >> 16) & 255, (mpq >> 8) & 255, mpq & 255],
  });
  events.push({
    tick: 0,
    bytes: [0xff, 0x58, 0x04, beatsPerBar, Math.round(Math.log2(denom)), 24, 8],
  });

  for (const ln of parseContent(content, semitones)) {
    if (ln.kind === "comment") {
      const name = str(ln.tokens[0]?.text ?? "");
      if (name.length)
        events.push({
          tick,
          bytes: [0xff, 0x06, ...vlq(name.length), ...name],
        });
      continue;
    }
    if (ln.kind !== "lyric") continue;
    for (const tok of ln.tokens) {
      if (!tok.chord) continue;
      const c = parseChord(tok.chord);
      if (!c) continue;
      const bassNote = 36 + (c.bass ?? c.root);
      const notes = [
        bassNote,
        ...chordIntervals(c.quality).map((i) => 60 + ((c.root + i) % 24)),
      ];
      for (const n of notes) events.push({ tick, bytes: [0x90, n, 0x60] });
      for (const n of notes)
        events.push({ tick: tick + barTicks - 1, bytes: [0x80, n, 0x40] });
      tick += barTicks;
    }
  }
  events.push({ tick: tick + 1, bytes: [0xff, 0x2f, 0x00] });

  events.sort(
    (a, b) =>
      a.tick - b.tick ||
      (a.bytes[0] === 0x80 ? -1 : 0) - (b.bytes[0] === 0x80 ? -1 : 0),
  );
  const track: number[] = [];
  let prev = 0;
  for (const e of events) {
    track.push(...vlq(e.tick - prev), ...e.bytes);
    prev = e.tick;
  }
  const header = [...str("MThd"), ...u32(6), ...u16(0), ...u16(1), ...u16(PPQ)];
  return new Uint8Array([
    ...header,
    ...str("MTrk"),
    ...u32(track.length),
    ...track,
  ]);
}
