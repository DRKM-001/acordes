import type { Voicing } from "@/lib/chord-shapes";

const STRINGS = 6;
const FRETS = 5;

/** Small SVG guitar chord box. Uses currentColor so it follows the theme. */
export function ChordDiagram({ voicing, name }: { voicing: Voicing; name: string }) {
  const w = 96, h = 112;
  const left = 16, top = 24, right = 84, bottom = 104;
  const sx = (right - left) / (STRINGS - 1);
  const fy = (bottom - top) / FRETS;
  const x = (s: number) => left + s * sx;
  const y = (f: number) => top + (f - 0.5) * fy; // dot centre within fret f (1-based)

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`${name} chord diagram`} className="text-foreground">
      {/* nut or base fret label */}
      {voicing.base === 1 ? (
        <rect x={left - 1} y={top - 3} width={right - left + 2} height={3} fill="currentColor" />
      ) : (
        <text x={left - 6} y={y(1) + 4} fontSize="10" textAnchor="end" fill="currentColor" className="font-mono">
          {voicing.base}
        </text>
      )}
      {/* frets */}
      {Array.from({ length: FRETS + 1 }, (_, i) => (
        <line key={`f${i}`} x1={left} x2={right} y1={top + i * fy} y2={top + i * fy} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
      ))}
      {/* strings */}
      {Array.from({ length: STRINGS }, (_, i) => (
        <line key={`s${i}`} x1={x(i)} x2={x(i)} y1={top} y2={bottom} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />
      ))}
      {/* barre */}
      {voicing.barre && (
        <rect
          x={x(voicing.barre.from) - 5}
          y={y(voicing.barre.fret - voicing.base + 1) - 5}
          width={x(voicing.barre.to) - x(voicing.barre.from) + 10}
          height={10}
          rx={5}
          fill="currentColor"
          opacity={0.9}
        />
      )}
      {/* markers */}
      {voicing.frets.map((f, i) => {
        if (f === -1) return <text key={i} x={x(i)} y={top - 8} fontSize="9" textAnchor="middle" fill="currentColor" opacity={0.7}>×</text>;
        if (f === 0) return <circle key={i} cx={x(i)} cy={top - 11} r={2.8} fill="none" stroke="currentColor" strokeWidth={1.2} />;
        const rel = f - voicing.base + 1;
        if (rel < 1 || rel > FRETS) return null;
        if (voicing.barre && f === voicing.barre.fret && i >= voicing.barre.from && i <= voicing.barre.to) return null;
        return <circle key={i} cx={x(i)} cy={y(rel)} r={5} fill="currentColor" />;
      })}
    </svg>
  );
}
