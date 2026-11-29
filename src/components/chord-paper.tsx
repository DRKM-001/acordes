"use client";

import { parseContent } from "@/lib/chords";
import { useT } from "@/lib/i18n/client";
import { ChordHover } from "@/components/chord-hover";

// Subtle paper grain (SVG noise), tiled.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.6 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * A sheet of paper for chord sheets. Write mode shows a plain textarea on the
 * sheet; preview mode renders the parsed chord sheet. The textarea stays
 * mounted (hidden in preview) so the form submission includes its value.
 */
export function ChordPaper({
  name,
  value,
  onChange,
  placeholder,
  mode,
  title,
  artist,
  songKey,
  capo,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mode: "write" | "preview";
  title?: string;
  artist?: string;
  songKey: string | null;
  capo: number | null;
}) {
  const lines = parseContent(value);
  const t = useT();

  return (
    <div className="relative min-h-[75vh] rounded-lg border border-border/60 bg-white shadow-md ring-1 ring-black/5 dark:bg-card dark:ring-white/5">
      {/* grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-lg opacity-[0.06] mix-blend-multiply dark:opacity-[0.08] dark:mix-blend-screen"
        style={{ backgroundImage: GRAIN }}
      />

      {/* header on the sheet */}
      <div className="relative px-10 pt-10 sm:px-14">
        <div className="min-h-7 text-2xl font-semibold tracking-tight text-foreground">
          {title || <span className="text-muted-foreground/40">{t("editor.untitled")}</span>}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          {artist && <span>{artist}</span>}
          {songKey && <span>{t("song.key")} <strong className="text-foreground">{songKey}</strong></span>}
          {!!capo && <span>{t("song.capo")} <strong className="text-foreground">{capo}</strong></span>}
        </div>
      </div>

      <textarea
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        className={[
          "relative block min-h-[60vh] w-full resize-y bg-transparent px-10 py-8 font-mono text-[15px] leading-7 text-foreground outline-none sm:px-14",
          "placeholder:text-muted-foreground/40",
          mode === "preview" ? "hidden" : "",
        ].join(" ")}
      />

      {mode === "preview" && (
        <div className="relative px-10 py-8 font-mono text-[15px] leading-7 text-lyric sm:px-14">
          {value.trim() === "" ? (
            <p className="text-muted-foreground/50">{t("editor.nothing")}</p>
          ) : (
            lines.map((line, i) => {
              if (line.kind === "blank") return <div key={i} className="h-7" />;
              if (line.kind === "comment")
                return (
                  <div key={i} className="mt-5 mb-1 text-[10.5px] font-semibold tracking-[0.14em] text-section uppercase">
                    {line.tokens[0]?.text}
                  </div>
                );
              const hasChords = line.tokens.some((t) => t.chord);
              return (
                <div key={i} className="flex flex-wrap whitespace-pre">
                  {line.tokens.map((t, j) => (
                    <span key={j} className="inline-flex flex-col">
                      {hasChords && <span className="h-5 leading-5 font-bold text-chord">{t.chord ? <ChordHover chord={t.chord} /> : ""}</span>}
                      <span>{t.text || (t.chord ? " " : "")}</span>
                    </span>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
