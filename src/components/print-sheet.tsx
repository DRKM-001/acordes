import { parseContent, transposeKey } from "@/lib/chords";
import type { Song } from "@/lib/types";

/** Paper rendering of one song: chords above lyrics, section labels, header. Server component, no interactivity. */
export function PrintSheet({
  song,
  semitones = 0,
  number,
  keyLabel,
  capoLabel,
}: {
  song: Song;
  semitones?: number;
  number?: number;
  keyLabel: string;
  capoLabel: string;
}) {
  const lines = parseContent(song.content, semitones);
  const key = transposeKey(song.key, semitones);
  return (
    <section className="print-song">
      <header className="print-head">
        <h1>
          {number != null && <span className="print-num">{number}.</span>}{" "}
          {song.title}
        </h1>
        <div className="print-meta">
          {song.artist && <span>{song.artist}</span>}
          {key && (
            <span>
              <b>{keyLabel}</b> {key}
            </span>
          )}
          {!!song.capo && (
            <span>
              <b>{capoLabel}</b> {song.capo}
            </span>
          )}
          {song.scripture && <span>{song.scripture}</span>}
        </div>
      </header>
      <div className="print-body">
        {lines.map((ln, i) => {
          if (ln.kind === "blank")
            return <div key={i} className="print-blank" />;
          if (ln.kind === "comment")
            return (
              <div key={i} className="print-section">
                {ln.tokens[0]?.text}
              </div>
            );
          const hasChords = ln.tokens.some((t) => t.chord);
          return (
            <div key={i} className="print-line">
              {hasChords && (
                <div className="print-chords">
                  {ln.tokens.map((t, j) => (
                    <span key={j} className="print-seg">
                      <span className="print-chord">{t.chord ?? ""}</span>
                      <span className="print-ghost">
                        {t.text || (t.chord ? " " : "")}
                      </span>
                    </span>
                  ))}
                </div>
              )}
              <div className="print-lyric">
                {ln.tokens.map((t) => t.text).join("")}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
