// Minimal ChordPro-style helpers.
// Content format: lyrics with inline chords in brackets, e.g.
//   [G]Amazing grace, how [C]sweet the [G]sound
// Lines starting with "#" are comments. "{title: ...}" style directives are ignored for now.

const SHARPS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const FLAT_KEYS = new Set([
  "F",
  "Bb",
  "Eb",
  "Ab",
  "Db",
  "Gb",
  "Dm",
  "Gm",
  "Cm",
  "Fm",
  "Bbm",
  "Ebm",
]);

const CHORD_RE = /^([A-G](?:#|b)?)(.*)$/;

function noteIndex(note: string): number {
  const i = SHARPS.indexOf(note);
  return i >= 0 ? i : FLATS.indexOf(note);
}

export function transposeChord(
  chord: string,
  semitones: number,
  preferFlats = false,
): string {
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
  return bi < 0
    ? `${root}/${bass}`
    : `${root}/${scale[(bi + semitones + 120) % 12]}${b[2]}`;
}

export function transposeKey(
  key: string | null,
  semitones: number,
): string | null {
  if (!key) return key;
  const target = transposeChord(key, semitones, false);
  // re-spell with flats if the resulting key is conventionally flat
  const flatSpelling = transposeChord(key, semitones, true);
  return FLAT_KEYS.has(flatSpelling) ? flatSpelling : target;
}

// ---- "Chords over lyrics" (as pasted from most chord sites) → inline [Chord] format ----

/** One chord symbol: G, F#m7, Bbmaj7, Dsus4, Asus2/E, C/G, E7(b9), A°, Gadd9 … */
const CHORD_TOKEN =
  /^[A-G](?:#|b)?(?:maj|min|m|M|dim|aug|sus|add|°|ø|\+|-)?(?:\d{1,2})?(?:(?:maj|sus|add|b|#|\+|-)?\d{1,2})*(?:\([^)]*\))?(?:\/[A-G](?:#|b)?)?$/;
/** Things allowed between chords on a chord line: - | / x2 ( ) % … */
const CHORD_LINE_FILLER = /^(?:[-|/%.*~]+|x\d+|\d+x|\(|\)|\(x\d+\))$/i;

export function isChordSymbol(word: string) {
  return CHORD_TOKEN.test(word);
}

/** A line made only of chord symbols (and separators like "-" or "|"). */
export function isChordLine(line: string) {
  if (/[[\]{}]/.test(line) || line.trim().startsWith("#")) return false;
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  let chords = 0;
  for (const w of words) {
    const bare = w.replace(/^\(|\)$/g, "");
    if (CHORD_TOKEN.test(bare)) chords++;
    else if (!CHORD_LINE_FILLER.test(w)) return false;
  }
  return chords > 0;
}

/** Section headings written without "#": "ESTROFA 1", "Coro 2:", "(Se repite coro 1)", "Puente". */
const SECTION_WORDS =
  "intro|introducci[oó]n|verso|verse|estrofa|pre-?coro|pre-?chorus|coro|chorus|estribillo|puente|bridge|interludio|interlude|instrumental|solo|outro|final|tag|refr[aá]n";
/** "Coro", "ESTROFA 2", "Verso 1:", "Coro x2", "[Puente]"-style without brackets … */
const SECTION_RE = new RegExp(
  `^(?:${SECTION_WORDS})(?:\\s+(?:\\d+|[IVX]+))?(?:\\s*[x×]\\s*\\d+)?\\s*:?$`,
  "i",
);
/** "(Se repite coro 1)", "(Coro x2)", "(Repetir puente)" — any short note in parentheses about a section. */
const SECTION_NOTE_RE = new RegExp(
  `^\\(.*\\b(?:${SECTION_WORDS}|se repite|repetir|repeat)\\b.*\\)$`,
  "i",
);

export function isSectionLine(line: string) {
  const t = line.trim();
  return (
    t.length <= 40 &&
    !/[[\]]/.test(t) &&
    (SECTION_RE.test(t) || SECTION_NOTE_RE.test(t))
  );
}

/** Put each chord of a chord line into the lyric line below it, at the same column. */
function mergeChordLine(chordLine: string, lyric: string) {
  const cl = chordLine.replace(/\t/g, "    ");
  let out = lyric.replace(/\t/g, "    ");
  const hits = [...cl.matchAll(/\S+/g)].filter((m) =>
    CHORD_TOKEN.test(m[0].replace(/^\(|\)$/g, "")),
  );
  for (const m of hits.reverse()) {
    const col = m.index ?? 0;
    if (out.length < col) out = out.padEnd(col, " ");
    out = `${out.slice(0, col)}[${m[0].replace(/^\(|\)$/g, "")}]${out.slice(col)}`;
  }
  return out;
}

/** A chord line with no lyric under it ("Bm - A - D"): bracket each chord in place. */
function bracketChordLine(chordLine: string) {
  // Separators ("-", "|") become spacing so the chords read as one clean row.
  return chordLine
    .replace(/\S+/g, (w) => {
      const bare = w.replace(/^\(|\)$/g, "");
      if (CHORD_TOKEN.test(bare)) return `[${bare}]`;
      return CHORD_LINE_FILLER.test(w) ? " ".repeat(w.length) : w;
    })
    .trimEnd();
}

/**
 * Normalize pasted songs to the app's format: chord-over-lyric pairs become inline [Chord]s,
 * lone chord lines get bracketed, and bare section titles become "# Section". Content already in
 * [Chord] format passes through unchanged.
 */
export function normalizeContent(content: string): string {
  const lines = content.split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isChordLine(line)) {
      const next = lines[i + 1];
      if (
        next !== undefined &&
        next.trim() !== "" &&
        !isChordLine(next) &&
        !isSectionLine(next) &&
        !next.trim().startsWith("#") &&
        !/\[[^\]]+\]/.test(next)
      ) {
        out.push(mergeChordLine(line, next).trimEnd());
        i++;
      } else out.push(bracketChordLine(line.trim()));
      continue;
    }
    if (isSectionLine(line) && !line.trim().startsWith("#")) {
      out.push(`# ${line.trim().replace(/:$/, "")}`);
      continue;
    }
    out.push(line);
  }
  return out.join("\n");
}

export type Token = { chord: string | null; text: string };
export type Line = {
  kind: "comment" | "lyric" | "blank";
  tokens: Token[];
  raw: string;
};

export function parseContent(
  content: string,
  semitones = 0,
  preferFlats = false,
): Line[] {
  return normalizeContent(content)
    .split(/\r?\n/)
    .map((raw) => {
      if (raw.trim() === "") return { kind: "blank", tokens: [], raw };
      if (raw.trim().startsWith("#"))
        return {
          kind: "comment",
          tokens: [{ chord: null, text: raw.replace(/^\s*#\s?/, "") }],
          raw,
        };
      const tokens: Token[] = [];
      const re = /\[([^\]]+)\]/g;
      let last = 0;
      let match: RegExpExecArray | null;
      let pendingChord: string | null = null;
      while ((match = re.exec(raw)) !== null) {
        const text = raw.slice(last, match.index);
        if (text || pendingChord !== null)
          tokens.push({ chord: pendingChord, text });
        pendingChord = semitones
          ? transposeChord(match[1], semitones, preferFlats)
          : match[1];
        last = re.lastIndex;
      }
      tokens.push({ chord: pendingChord, text: raw.slice(last) });
      return { kind: "lyric", tokens, raw };
    });
}

export function extractChords(content: string): string[] {
  const set = new Set<string>();
  for (const m of normalizeContent(content).matchAll(/\[([^\]]+)\]/g))
    set.add(m[1]);
  return [...set];
}

/** Semitones from `from` key to `to` key (0..11), or 0 if either is unknown. */
export function semitonesBetween(
  from: string | null,
  to: string | null,
): number {
  if (!from || !to) return 0;
  const a = from.match(CHORD_RE),
    b = to.match(CHORD_RE);
  if (!a || !b) return 0;
  const ai = noteIndex(a[1]),
    bi = noteIndex(b[1]);
  if (ai < 0 || bi < 0) return 0;
  return (bi - ai + 12) % 12;
}

// ---------- Engineer-side helpers: chord theory, Nashville numbers, structure ----------

export type ParsedChord = {
  root: number;
  quality: string;
  bass: number | null;
  raw: string;
};

/** Split a chord symbol into root (0–11), quality suffix and optional bass note. */
export function parseChord(chord: string): ParsedChord | null {
  const [main, bassStr] = chord.split("/");
  const m = main.match(CHORD_RE);
  if (!m) return null;
  const root = noteIndex(m[1]);
  if (root < 0) return null;
  let bass: number | null = null;
  if (bassStr) {
    const b = bassStr.match(CHORD_RE);
    if (b) bass = noteIndex(b[1]);
  }
  return { root, quality: m[2], bass, raw: chord };
}

/** Pitch-class intervals for a quality suffix (relative to the root). */
export function chordIntervals(quality: string): number[] {
  const q = quality.toLowerCase();
  const has = (s: string) => q.includes(s);
  let tones: number[];
  if (has("dim7")) tones = [0, 3, 6, 9];
  else if (has("dim") || q === "°" || has("o")) tones = [0, 3, 6];
  else if (has("m7b5") || has("ø")) tones = [0, 3, 6, 10];
  else if (has("aug") || has("+")) tones = [0, 4, 8];
  else if (has("sus2")) tones = [0, 2, 7];
  else if (has("sus4") || has("sus")) tones = [0, 5, 7];
  else if (has("maj7") || has("Δ") || has("ma7")) tones = [0, 4, 7, 11];
  else if (/^m(?!aj)/.test(q) || has("min") || q.startsWith("-"))
    tones = has("7") ? [0, 3, 7, 10] : [0, 3, 7];
  else tones = has("7") ? [0, 4, 7, 10] : [0, 4, 7];
  if (has("add9") || has("9")) tones = [...tones, 14];
  if (has("6") && !has("sus")) tones = [...tones.filter((t) => t !== 10), 9];
  if (has("add11") || has("11")) tones = [...tones, 17];
  if (
    has("5") &&
    !has("sus") &&
    !has("m7b5") &&
    !/\d5/.test(q) &&
    q.replace(/[^0-9]/g, "") === "5"
  )
    tones = [0, 7];
  return [...new Set(tones)].sort((a, b) => a - b);
}

const DEGREE_NAMES = [
  "1",
  "b2",
  "2",
  "b3",
  "3",
  "4",
  "b5",
  "5",
  "b6",
  "6",
  "b7",
  "7",
];

/** Nashville number for a chord in a key, e.g. "Am" in C → "6m", "G/B" in C → "5/7". */
export function nashville(chord: string, key: string | null): string {
  if (!key) return chord;
  const k = key.match(CHORD_RE);
  const c = parseChord(chord);
  if (!k || !c) return chord;
  const tonic = noteIndex(k[1]);
  if (tonic < 0) return chord;
  const minorKey = /m$/.test(key) && !/maj/.test(key);
  // In a minor key, number from the relative major so chords read conventionally (6m is the i chord).
  const ref = minorKey ? (tonic + 3) % 12 : tonic;
  const deg = (n: number) => DEGREE_NAMES[(n - ref + 12) % 12];
  const q = c.quality.replace(/^maj(?!7)/, "").replace(/^min/, "m");
  const base = `${deg(c.root)}${q}`;
  return c.bass != null ? `${base}/${deg(c.bass)}` : base;
}

/** Compact structure line from "# Section" headings: "Intro · V1 · Coro · V2 · Coro ×2 · Puente". */
export function structureMap(content: string): string[] {
  const out: string[] = [];
  for (const raw of normalizeContent(content).split(/\r?\n/)) {
    const m = raw.match(/^\s*#\s*(.+?)\s*$/);
    if (!m) continue;
    const name = m[1].replace(/\s+/g, " ");
    out.push(name);
  }
  // collapse immediate repeats into ×n
  const packed: string[] = [];
  for (const s of out) {
    const last = packed[packed.length - 1];
    const lm = last?.match(/^(.*?)(?: ×(\d+))?$/);
    if (lm && lm[1] === s)
      packed[packed.length - 1] = `${s} ×${Number(lm[2] ?? 1) + 1}`;
    else packed.push(s);
  }
  return packed;
}
