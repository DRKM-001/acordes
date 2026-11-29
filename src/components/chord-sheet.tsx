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
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-1.5 text-sm text-muted-foreground">
        {!!capo && <span className="mr-2">Capo <strong className="text-foreground">{capo}</strong></span>}
        <span>Key</span>
        <Button variant="ghost" size="icon-xs" onClick={() => setSemitones((s) => s - 1)} aria-label="Transpose down">
          <Minus className="size-3" />
        </Button>
        <Badge variant={semitones ? "default" : "secondary"} className="min-w-8 justify-center font-mono">
          {shownKey ?? (semitones > 0 ? `+${semitones}` : semitones)}
        </Badge>
        <Button variant="ghost" size="icon-xs" onClick={() => setSemitones((s) => s + 1)} aria-label="Transpose up">
          <Plus className="size-3" />
        </Button>
        {semitones !== 0 && (
          <Button variant="ghost" size="icon-xs" onClick={() => setSemitones(0)} aria-label="Reset key">
            <RotateCcw className="size-3" />
          </Button>
        )}
      </div>

      <div className="font-mono text-[13px] leading-6">
        {lines.map((line, i) => {
          if (line.kind === "blank") return <div key={i} className="h-4" />;
          if (line.kind === "comment")
            return (
              <div key={i} className="mt-4 mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:mt-0">
                {line.tokens[0]?.text}
              </div>
            );
          const hasChords = line.tokens.some((t) => t.chord);
          return (
            <div key={i} className="flex flex-wrap whitespace-pre">
              {line.tokens.map((t, j) => (
                <span key={j} className="inline-flex flex-col">
                  {hasChords && (
                    <span className="h-4 leading-4 font-semibold text-primary">{t.chord ?? ""}</span>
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
