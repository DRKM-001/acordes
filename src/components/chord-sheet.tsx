"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { parseContent, transposeKey } from "@/lib/chords";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";
import { ChordHover } from "@/components/chord-hover";
import { Minus, Pencil, Plus, RotateCcw } from "lucide-react";

export function ChordSheet({
  title,
  artist,
  tags,
  content,
  songKey,
  capo,
  editHref,
  initialSemitones = 0,
}: {
  title: string;
  artist: string | null;
  tags: string[] | null;
  content: string;
  songKey: string | null;
  capo: number | null;
  editHref?: string | null;
  initialSemitones?: number;
}) {
  const [semitones, setSemitones] = useState(initialSemitones);
  const t = useT();
  const preferFlats = /b$|^F$|^Bb|^Eb|^Ab|^Db/.test(songKey ?? "");
  const lines = parseContent(content, semitones, preferFlats);
  const shownKey = transposeKey(songKey, semitones);

  return (
    <div className="space-y-4">
      {/* Header: title + meta on the left, transpose + edit on the right */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span>{title}</span>
            {editHref && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                nativeButton={false}
                render={<Link href={editHref} />}
                aria-label={t("song.edit")}
              >
                <Pencil className="size-4" />
              </Button>
            )}
          </h1>
          {artist && <p className="text-sm text-muted-foreground">{artist}</p>}
          {!!tags?.length && (
            <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground/80">
              {tags.map((t) => (
                <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="hover:text-foreground hover:underline">
                  #{t}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {!!capo && <span className="mr-2">{t("song.capo")} <strong className="text-foreground">{capo}</strong></span>}
          <span>{t("song.key")}</span>
          <Button variant="ghost" size="icon-xs" onClick={() => setSemitones((s) => s - 1)} aria-label={t("song.transposeDown")}>
            <Minus className="size-3" />
          </Button>
          <Badge variant="secondary" className={cn("min-w-8 justify-center font-mono font-bold", semitones ? "bg-chord text-background" : "bg-chord-bg text-chord")}>
            {shownKey ?? (semitones > 0 ? `+${semitones}` : semitones)}
          </Badge>
          <Button variant="ghost" size="icon-xs" onClick={() => setSemitones((s) => s + 1)} aria-label={t("song.transposeUp")}>
            <Plus className="size-3" />
          </Button>
          {semitones !== initialSemitones && (
            <Button variant="ghost" size="icon-xs" onClick={() => setSemitones(initialSemitones)} aria-label={t("song.resetKey")}>
              <RotateCcw className="size-3" />
            </Button>
          )}
        </div>
      </div>

      <div className="font-mono text-[13px] leading-6 text-lyric">
        {lines.map((line, i) => {
          if (line.kind === "blank") return <div key={i} className="h-4" />;
          if (line.kind === "comment")
            return (
              <div key={i} className="mt-5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-section first:mt-0">
                {line.tokens[0]?.text}
              </div>
            );
          const hasChords = line.tokens.some((t) => t.chord);
          return (
            <div key={i} className="flex flex-wrap whitespace-pre">
              {line.tokens.map((t, j) => (
                <span key={j} className="inline-flex flex-col">
                  {hasChords && (
                    <span className="h-4 leading-4 font-bold text-chord">{t.chord ? <ChordHover chord={t.chord} /> : ""}</span>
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
