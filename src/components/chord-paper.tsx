"use client";

import { parseContent } from "@/lib/chords";

/**
 * A "writing paper" editor for chord sheets. Renders a ruled-paper textarea in
 * write mode and the parsed chord sheet in preview mode. The textarea is always
 * mounted (hidden in preview) so the form submission includes its value.
 */
export function ChordPaper({
  name,
  value,
  onChange,
  placeholder,
  mode,
  songKey,
  capo,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mode: "write" | "preview";
  songKey: string | null;
  capo: number | null;
}) {
  const lines = parseContent(value);

  return (
    <div className="relative min-h-[70vh] overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* red margin line, like a notebook */}
      <div className="pointer-events-none absolute inset-y-0 left-10 w-px bg-destructive/30" aria-hidden />

      <textarea
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        className={[
          "block h-full min-h-[70vh] w-full resize-y bg-transparent px-14 py-6 font-mono text-sm leading-7 outline-none",
          "placeholder:text-muted-foreground/50",
          "[background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_27px,color-mix(in_oklch,var(--border),transparent_30%)_27px,color-mix(in_oklch,var(--border),transparent_30%)_28px)]",
          "[background-position:0_24px]",
          mode === "preview" ? "hidden" : "",
        ].join(" ")}
      />

      {mode === "preview" && (
        <div className="px-14 py-6 font-mono text-sm leading-7">
          <div className="mb-4 flex gap-4 text-xs text-muted-foreground">
            {songKey && <span>Key <strong className="text-foreground">{songKey}</strong></span>}
            {!!capo && <span>Capo <strong className="text-foreground">{capo}</strong></span>}
          </div>
          {value.trim() === "" ? (
            <p className="text-muted-foreground/60">Nothing to preview yet.</p>
          ) : (
            lines.map((line, i) => {
              if (line.kind === "blank") return <div key={i} className="h-7" />;
              if (line.kind === "comment")
                return (
                  <div key={i} className="mt-4 mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {line.tokens[0]?.text}
                  </div>
                );
              const hasChords = line.tokens.some((t) => t.chord);
              return (
                <div key={i} className="flex flex-wrap whitespace-pre">
                  {line.tokens.map((t, j) => (
                    <span key={j} className="inline-flex flex-col">
                      {hasChords && <span className="h-5 leading-5 font-semibold text-primary">{t.chord ?? ""}</span>}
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
