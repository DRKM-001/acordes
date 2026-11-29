// Minimal ChordPro-style helpers.
// Content format: lyrics with inline chords in brackets, e.g.
//   [G]Amazing grace, how [C]sweet the [G]sound
// Lines starting with "#" are comments. "{title: ...}" style directives are ignored for now.

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"]);

const CHORD_RE = /^([A-G](?:#|b)?)(.*)$/;

function noteIndex(note: string): number {
  const i = SHARPS.indexOf(note);
  return i >= 0 ? i : FLATS.indexOf(note);
}

export function transposeChord(chord: string, semitones: number, preferFlats = false): string {
  // handle slash chords: G/B
  const [main, bass] = chord.split("/");
  const m = main.match(CHORD_RE);
  if (!m) return chord;
  const idx = noteIndex(m[1]);
  if (idx < 0) return chord;
  const scale = preferFlats ? FLATS : SHARPS;
  const root = scale[(idx + semitones + 120) % 12] + m[2];
  if (!bass) return root;
  const b = bass.match(CHORD_RE);
  if (!b) return `${root}/${bass}`;
  const bi = noteIndex(b[1]);
  return bi < 0 ? `${root}/${bass}` : `${root}/${scale[(bi + semitones + 120) % 12]}${b[2]}`;
}

export function transposeKey(key: string | null, semitones: number): string | null {
  if (!key) return key;
  const target = transposeChord(key, semitones, false);
  // re-spell with flats if the resulting key is conventionally flat
  const flatSpelling = transposeChord(key, semitones, true);
  return FLAT_KEYS.has(flatSpelling) ? flatSpelling : target;
}

export type Token = { chord: string | null; text: string };
export type Line = { kind: "comment" | "lyric" | "blank"; tokens: Token[]; raw: string };

export function parseContent(content: string, semitones = 0, preferFlats = false): Line[] {
  return content.split(/\r?\n/).map((raw) => {
    if (raw.trim() === "") return { kind: "blank", tokens: [], raw };
    if (raw.trim().startsWith("#")) return { kind: "comment", tokens: [{ chord: null, text: raw.replace(/^\s*#\s?/, "") }], raw };
    const tokens: Token[] = [];
    const re = /\[([^\]]+)\]/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let pendingChord: string | null = null;
    while ((match = re.exec(raw)) !== null) {
      const text = raw.slice(last, match.index);
      if (text || pendingChord !== null) tokens.push({ chord: pendingChord, text });
      pendingChord = semitones ? transposeChord(match[1], semitones, preferFlats) : match[1];
      last = re.lastIndex;
    }
    tokens.push({ chord: pendingChord, text: raw.slice(last) });
    return { kind: "lyric", tokens, raw };
  });
}

export function extractChords(content: string): string[] {
  const set = new Set<string>();
  for (const m of content.matchAll(/\[([^\]]+)\]/g)) set.add(m[1]);
  return [...set];
}

/** Semitones from `from` key to `to` key (0..11), or 0 if either is unknown. */
export function semitonesBetween(from: string | null, to: string | null): number {
  if (!from || !to) return 0;
  const a = from.match(CHORD_RE), b = to.match(CHORD_RE);
  if (!a || !b) return 0;
  const ai = noteIndex(a[1]), bi = noteIndex(b[1]);
  if (ai < 0 || bi < 0) return 0;
  return (bi - ai + 12) % 12;
}
