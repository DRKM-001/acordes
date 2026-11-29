import { parseContent, transposeKey } from "@/lib/chords";
import type { Song } from "@/lib/types";
import QRCode from "qrcode";

/** Paper rendering of one song: chords above lyrics, section labels, header. Server component, no interactivity. */
export async function PrintSheet({
  song,
  semitones = 0,
  number,
  keyLabel,
  capoLabel,
  url,
  footer,
}: {
  song: Song;
  semitones?: number;
  number?: number;
  keyLabel: string;
  capoLabel: string;
  /** Absolute URL for the footer QR code. */
  url: string;
  /** Text under/next to the QR (defaults to the URL without protocol). */
  footer?: string;
}) {
  const qr = await QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#1a1916", light: "#0000" },
  });
  const footerText = footer ?? url.replace(/^https?:\/\//, "");
  const lines = parseContent(song.content, semitones);
  const key = transposeKey(song.key, semitones);
  // Rough page budget: a lyric line with chords is two rows. Past ~40 rows, go two columns in smaller type.
  const rows = lines.reduce(
    (n, ln) =>
      n +
      (ln.kind === "blank"
        ? 0.6
        : ln.kind === "comment"
          ? 1.4
          : ln.tokens.some((t) => t.chord)
            ? 2
            : 1),
    0,
  );
  const dense =
    rows > 40 ? (rows > 80 ? "print-dense print-xdense" : "print-dense") : "";
  return (
    <section className={`print-song ${dense}`}>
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
                    <span
                      key={j}
                      className="print-seg"
                      style={
                        t.chord
                          ? { minWidth: `${t.chord.length + 1}ch` }
                          : undefined
                      }
                    >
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
      <footer className="print-footer">
        <span className="wordmark">♪ acordes.io/canciones</span>
        <span className="print-qr-wrap">
          <span className="print-footer-text">{footerText}</span>
          <span className="print-qr" dangerouslySetInnerHTML={{ __html: qr }} />
        </span>
      </footer>
    </section>
  );
}
