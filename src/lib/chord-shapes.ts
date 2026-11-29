// Guitar voicings. frets are low E → high e; -1 = muted, 0 = open.
// `base` is the fret shown at the top of the diagram (1 = nut).

export type Voicing = { frets: number[]; base: number; barre?: { fret: number; from: number; to: number } };

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_TO_SHARP: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E" };

// Hand-picked open / common shapes, keyed by normalized chord name.
const OPEN: Record<string, Voicing> = {
  C:     { frets: [-1, 3, 2, 0, 1, 0], base: 1 },
  D:     { frets: [-1, -1, 0, 2, 3, 2], base: 1 },
  E:     { frets: [0, 2, 2, 1, 0, 0], base: 1 },
  F:     { frets: [1, 3, 3, 2, 1, 1], base: 1, barre: { fret: 1, from: 0, to: 5 } },
  G:     { frets: [3, 2, 0, 0, 0, 3], base: 1 },
  A:     { frets: [-1, 0, 2, 2, 2, 0], base: 1 },
  B:     { frets: [-1, 2, 4, 4, 4, 2], base: 1, barre: { fret: 2, from: 1, to: 5 } },
  Am:    { frets: [-1, 0, 2, 2, 1, 0], base: 1 },
  Bm:    { frets: [-1, 2, 4, 4, 3, 2], base: 1, barre: { fret: 2, from: 1, to: 5 } },
  Dm:    { frets: [-1, -1, 0, 2, 3, 1], base: 1 },
  Em:    { frets: [0, 2, 2, 0, 0, 0], base: 1 },
  "F#m": { frets: [2, 4, 4, 2, 2, 2], base: 1, barre: { fret: 2, from: 0, to: 5 } },
  A7:    { frets: [-1, 0, 2, 0, 2, 0], base: 1 },
  B7:    { frets: [-1, 2, 1, 2, 0, 2], base: 1 },
  C7:    { frets: [-1, 3, 2, 3, 1, 0], base: 1 },
  D7:    { frets: [-1, -1, 0, 2, 1, 2], base: 1 },
  E7:    { frets: [0, 2, 0, 1, 0, 0], base: 1 },
  G7:    { frets: [3, 2, 0, 0, 0, 1], base: 1 },
  Am7:   { frets: [-1, 0, 2, 0, 1, 0], base: 1 },
  Dm7:   { frets: [-1, -1, 0, 2, 1, 1], base: 1 },
  Em7:   { frets: [0, 2, 0, 0, 0, 0], base: 1 },
  Cmaj7: { frets: [-1, 3, 2, 0, 0, 0], base: 1 },
  Dmaj7: { frets: [-1, -1, 0, 2, 2, 2], base: 1 },
  Fmaj7: { frets: [-1, -1, 3, 2, 1, 0], base: 1 },
  Gmaj7: { frets: [3, 2, 0, 0, 0, 2], base: 1 },
  Amaj7: { frets: [-1, 0, 2, 1, 2, 0], base: 1 },
  Asus2: { frets: [-1, 0, 2, 2, 0, 0], base: 1 },
  Asus4: { frets: [-1, 0, 2, 2, 3, 0], base: 1 },
  Dsus2: { frets: [-1, -1, 0, 2, 3, 0], base: 1 },
  Dsus4: { frets: [-1, -1, 0, 2, 3, 3], base: 1 },
  Esus4: { frets: [0, 2, 2, 2, 0, 0], base: 1 },
  Cadd9: { frets: [-1, 3, 2, 0, 3, 0], base: 1 },
  Gsus4: { frets: [3, 3, 0, 0, 1, 3], base: 1 },
  Em9:   { frets: [0, 2, 0, 0, 0, 2], base: 1 },
  "G/B": { frets: [-1, 2, 0, 0, 0, 3], base: 1 },
  "D/F#": { frets: [2, 0, 0, 2, 3, 2], base: 1 },
  "C/E": { frets: [0, 3, 2, 0, 1, 0], base: 1 },
  "C/G": { frets: [3, 3, 2, 0, 1, 0], base: 1 },
  "Am/G": { frets: [3, 0, 2, 2, 1, 0], base: 1 },
  "F/C": { frets: [-1, 3, 3, 2, 1, 1], base: 1 },
  "A/C#": { frets: [-1, 4, 2, 2, 2, 0], base: 1 },
  "Em/G": { frets: [3, 2, 2, 0, 0, 0], base: 1 },
  "D/A": { frets: [-1, 0, 0, 2, 3, 2], base: 1 },
  Adim: { frets: [-1, 0, 1, 2, 1, 2], base: 1 },
  Bdim: { frets: [-1, 2, 3, 4, 3, -1], base: 1 },
  Edim: { frets: [0, 1, 2, 0, 2, 0], base: 1 },
  A6:   { frets: [-1, 0, 2, 2, 2, 2], base: 1 },
  E6:   { frets: [0, 2, 2, 1, 2, 0], base: 1 },
};

// Movable shapes (offsets from the root fret). E-shape has root on the 6th string, A-shape on the 5th.
const E_SHAPE: Record<string, number[]> = {
  "":     [0, 2, 2, 1, 0, 0],
  m:      [0, 2, 2, 0, 0, 0],
  "7":    [0, 2, 0, 1, 0, 0],
  m7:     [0, 2, 0, 0, 0, 0],
  maj7:   [0, -1, 1, 1, 0, -1],
  sus4:   [0, 2, 2, 2, 0, 0],
  sus2:   [0, 2, 4, 4, 0, 0],
  "6":    [0, -1, 2, 1, 2, -1],
  "9":    [0, 2, 0, 1, 0, 2],
};
const A_SHAPE: Record<string, number[]> = {
  "":     [-1, 0, 2, 2, 2, 0],
  m:      [-1, 0, 2, 2, 1, 0],
  "7":    [-1, 0, 2, 0, 2, 0],
  m7:     [-1, 0, 2, 0, 1, 0],
  maj7:   [-1, 0, 2, 1, 2, 0],
  sus4:   [-1, 0, 2, 2, 3, 0],
  sus2:   [-1, 0, 2, 2, 0, 0],
  dim:    [-1, 0, 1, 2, 1, -1],
  m7b5:   [-1, 0, 1, 0, 1, -1],
  add9:   [-1, 0, 2, 4, 2, 0],
};

export type ParsedChord = { root: string; quality: string; bass: string | null };

export function parseChord(name: string): ParsedChord | null {
  const [main, bass] = name.split("/");
  const m = main.match(/^([A-G](?:#|b)?)(.*)$/);
  if (!m) return null;
  const root = FLAT_TO_SHARP[m[1]] ?? m[1];
  let quality = m[2].trim();
  // normalise common spellings
  quality = quality
    .replace(/^min(or)?/, "m")
    .replace(/^M7$|^Maj7$|^ma7$/, "maj7")
    .replace(/^mi7$/, "m7")
    .replace(/^°$|^o$/, "dim");
  return { root, quality, bass: bass ? (FLAT_TO_SHARP[bass] ?? bass) : null };
}

function barreFor(frets: number[], rootFret: number): Voicing["barre"] | undefined {
  const idx = frets.map((f, i) => (f === rootFret ? i : -1)).filter((i) => i >= 0);
  if (idx.length < 2) return undefined;
  return { fret: rootFret, from: idx[0], to: idx[idx.length - 1] };
}

function movable(shape: number[], rootFret: number): Voicing {
  const frets = shape.map((f) => (f < 0 ? -1 : f + rootFret));
  const played = frets.filter((f) => f > 0);
  const min = Math.min(...played);
  const max = Math.max(...played);
  const base = max <= 4 ? 1 : min;
  return { frets, base, barre: barreFor(frets, rootFret) };
}

/** Best-effort voicing for a chord name; null if we can't draw it. */
export function voicingFor(name: string): Voicing | null {
  const parsed = parseChord(name);
  if (!parsed) return null;
  const { root, quality, bass } = parsed;

  const normalized = `${root}${quality}${bass ? `/${bass}` : ""}`;
  if (OPEN[normalized]) return OPEN[normalized];
  // slash chord without a known inversion: fall back to the main chord
  if (bass && OPEN[`${root}${quality}`]) return OPEN[`${root}${quality}`];

  const semitone = SHARPS.indexOf(root);
  if (semitone < 0) return null;

  const eRoot = (semitone - 4 + 12) % 12;   // E = 0
  const aRoot = (semitone - 9 + 12) % 12;   // A = 0
  const eFret = eRoot === 0 ? 12 : eRoot;
  const aFret = aRoot === 0 ? 12 : aRoot;

  const candidates: Voicing[] = [];
  if (E_SHAPE[quality]) candidates.push(movable(E_SHAPE[quality], eFret));
  if (A_SHAPE[quality]) candidates.push(movable(A_SHAPE[quality], aFret));
  if (!candidates.length) return null;
  // prefer the lower position
  candidates.sort((a, b) => a.base - b.base);
  return candidates[0];
}
