"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { parseContent, transposeKey } from "@/lib/chords";
import { Minus, Plus, RotateCcw } from "lucide-react";

export function ChordSheet({
  content,
  songKey,
  capo,
}: {
  content: string;
  songKey: string | null;
  capo: number | null;
}) {
  const [semitones, setSemitones] = useState(0);
  const preferFlats = /b$|^F$|^Bb|^Eb|^Ab|^Db/.test(songKey ?? "");
  const lines = parseContent(content, semitones, preferFlats);
  const shownKey = transposeKey(songKey, semitones);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Transpose</span>
        <Button variant="outline" size="icon" onClick={() => setSemitones((s) => s - 1)} aria-label="Down a semitone">
          <Minus className="size-4" />
        </Button>
        <Badge variant="secondary" className="min-w-10 justify-center font-mono">
          {semitones > 0 ? `+${semitones}` : semitones}
        </Badge>
        <Button variant="outline" size="icon" onClick={() => setSemitones((s) => s + 1)} aria-label="Up a semitone">
          <Plus className="size-4" />
        </Button>
        {semitones !== 0 && (
          <Button variant="ghost" size="sm" onClick={() => setSemitones(0)}>
            <RotateCcw className="size-4" /> Reset
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          {shownKey && <span>Key <strong className="text-foreground">{shownKey}</strong></span>}
          {!!capo && <span>Capo <strong className="text-foreground">{capo}</strong></span>}
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4 font-mono text-sm leading-relaxed sm:p-6">
        {lines.map((line, i) => {
          if (line.kind === "blank") return <div key={i} className="h-5" />;
          if (line.kind === "comment")
            return (
              <div key={i} className="my-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {line.tokens[0]?.text}
              </div>
            );
          const hasChords = line.tokens.some((t) => t.chord);
          return (
            <div key={i} className="flex flex-wrap whitespace-pre">
              {line.tokens.map((t, j) => (
                <span key={j} className="inline-flex flex-col">
                  {hasChords && (
                    <span className="h-5 font-semibold text-primary">{t.chord ?? ""}</span>
                  )}
                  <span>{t.text || (t.chord ? " " : "")}</span>
                </span>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
