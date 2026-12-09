"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  parseContent,
  transposeKey,
  nashville,
  structureMap,
  type Line,
} from "@/lib/chords";
import { ExportMenu } from "@/components/export-menu";
import { cn } from "@/lib/utils";
import { artistSlug } from "@/lib/artist-slug";
import { useT } from "@/lib/i18n/client";
import { ShareButton } from "@/components/share-button";
import { ChordHover } from "@/components/chord-hover";
import {
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  AArrowDown,
  AArrowUp,
  BookOpen,
  ExternalLink,
  Play,
  Hash,
  Clock3,
  Bookmark,
  BookmarkCheck,
  Loader2,
} from "lucide-react";

const SIZES = [12, 13, 15, 17, 19, 22, 26];
const SIZE_KEY = "acordes:sheet-size";
const PERFORM_SIZE_KEY = "acordes:perform-size";

function readStored(key: string) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return null;
    const v = Number(raw);
    return Number.isInteger(v) && v >= 0 && v < SIZES.length ? v : null;
  } catch {
    return null;
  }
}
const readSize = () => readStored(SIZE_KEY) ?? 1;
/** Performance mode: bigger by default on bigger screens, until the musician picks a size. */
const readPerformSize = () =>
  readStored(PERFORM_SIZE_KEY) ??
  (window.innerWidth >= 1024 ? 4 : window.innerWidth >= 640 ? 3 : 1);
function subscribeSize(cb: () => void) {
  window.addEventListener("acordes:size", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("acordes:size", cb);
    window.removeEventListener("storage", cb);
  };
}

export function ChordSheet({
  title,
  artist,
  tags,
  content,
  songKey,
  capo,
  editHref,
  initialSemitones = 0,
  scripture,
  referenceUrl,
  tempo,
  timeSig,
  notes,
  sharePath,
  initialCapo,
  savePref,
  savedPref,
  perform = false,
  columns = false,
  artistHref,
  titleExtra,
}: {
  title: string;
  artist: string | null;
  tags: string[] | null;
  content: string;
  songKey: string | null;
  capo: number | null;
  editHref?: string | null;
  initialSemitones?: number;
  scripture?: string | null;
  referenceUrl?: string | null;
  tempo?: number | null;
  timeSig?: string | null;
  notes?: string | null;
  sharePath?: string | null;
  /** This musician's capo (their saved one, else the song's). */
  initialCapo?: number | null;
  /** Signed-in on a song page: persist key+capo as "mine". Omit to hide the save button. */
  savePref?: (key: string | null, capo: number | null) => Promise<void>;
  /** What's currently saved, to show "saved" vs "save". */
  savedPref?: { key: string | null; capo: number | null } | null;
  /** Performance view: screen-sized text, controls that fade with the play bar. */
  perform?: boolean;
  /** Extra control next to the title (e.g. the 🔖 save-to-library toggle). */
  titleExtra?: React.ReactNode;
  /** Where the artist name links (an artist profile when one exists). */
  artistHref?: string;
  /** Flow sections into two columns on wide screens (set/event play, not autoscroll). */
  columns?: boolean;
}) {
  const [semitones, setSemitones] = useState(initialSemitones);
  const songCapo = capo ?? 0;
  const startCapo = initialCapo ?? songCapo;
  const [myCapo, setMyCapo] = useState(startCapo);
  const [saved, setSaved] = useState(savedPref ?? null);
  const [saving, startSave] = useTransition();
  const [numbers, setNumbers] = useState(false);
  const t = useT();

  // text size, remembered on this device (localStorage as an external store)
  const sizeIdx = useSyncExternalStore(
    subscribeSize,
    perform ? readPerformSize : readSize,
    () => 1,
  );
  const bumpSize = (d: number) => {
    const n = Math.min(SIZES.length - 1, Math.max(0, sizeIdx + d));
    try {
      localStorage.setItem(perform ? PERFORM_SIZE_KEY : SIZE_KEY, String(n));
    } catch {}
    window.dispatchEvent(new Event("acordes:size"));
  };
  const fontSize = SIZES[sizeIdx];
  const preferFlats = /b$|^F$|^Bb|^Eb|^Ab|^Db/.test(songKey ?? "");
  // Capo moves the shapes, not the sounding key: chords shift down by (my capo − the song's capo).
  const shapeShift = semitones - (myCapo - songCapo);
  const lines = parseContent(content, shapeShift, preferFlats);
  const shownKey = transposeKey(songKey, semitones);
  const shapesKey = transposeKey(songKey, shapeShift);
  const dirty = semitones !== initialSemitones || myCapo !== startCapo;
  const currentKey = semitones ? shownKey : null;
  const currentCapo = myCapo !== songCapo ? myCapo : null;
  // Reset: on a song page → the song's original; in a set list/event → the band's key and your capo.
  const resetSemis = savePref ? 0 : initialSemitones;
  const resetCapo = savePref ? songCapo : startCapo;
  const isSaved =
    !!saved && saved.key === currentKey && (saved.capo ?? null) === currentCapo;
  const structure = structureMap(content);
  // Two columns only when the longest line fits a column at this text size (~440px wide at lg);
  // otherwise one comfortably centered column.
  const longest = Math.max(
    0,
    ...content
      .split(/\r?\n/)
      .map((l) => l.replace(/\[[^\]]*\]/g, "").trimEnd().length),
  );
  const twoCols = columns && longest * fontSize * 0.6 <= 440;

  return (
    <div
      className={cn(
        "space-y-4",
        columns && !twoCols && "lg:mx-auto lg:max-w-3xl",
      )}
    >
      {/* Header: title + meta on the left, transpose + edit on the right */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span>{title}</span>
            {titleExtra}
            {sharePath && <ShareButton path={sharePath} title={title} />}
            {sharePath && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                nativeButton={false}
                render={
                  <Link
                    href={`${sharePath}/play${shownKey ? `?key=${encodeURIComponent(shownKey)}` : ""}`}
                  />
                }
                aria-label={t("perform.title")}
                title={t("perform.title")}
              >
                <Play className="size-4" />
              </Button>
            )}
            {sharePath && (
              <ExportMenu basePath={sharePath} keyName={shownKey} />
            )}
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
          {artist &&
            (perform ? (
              <p className="text-sm text-muted-foreground">{artist}</p>
            ) : (
              <Link
                href={artistHref ?? `/artists/${artistSlug(artist)}`}
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {artist}
              </Link>
            ))}
          {(tempo || timeSig || structure.length > 0) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-muted-foreground/80">
              {(tempo || timeSig) && (
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3" />{" "}
                  {[tempo ? `${tempo} bpm` : null, timeSig]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {structure.length > 0 && <span>{structure.join(" · ")}</span>}
            </div>
          )}
          {(scripture || referenceUrl) && (
            <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
              {scripture && (
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="size-3" /> {scripture}
                </span>
              )}
              {referenceUrl && (
                <a
                  href={referenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
                >
                  <ExternalLink className="size-3" />{" "}
                  {new URL(referenceUrl).hostname.replace(/^www\./, "")}
                </a>
              )}
            </div>
          )}
          {!!tags?.length && (
            <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground/80">
              {tags.map((t) => (
                <Link
                  key={t}
                  href={`/?q=${encodeURIComponent(t)}`}
                  className="hover:text-foreground hover:underline"
                >
                  #{t}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-1 text-sm text-muted-foreground",
            perform && "perform-chrome",
          )}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => bumpSize(-1)}
            disabled={sizeIdx === 0}
            aria-label={t("song.smaller")}
          >
            <AArrowDown className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => bumpSize(1)}
            disabled={sizeIdx === SIZES.length - 1}
            aria-label={t("song.larger")}
          >
            <AArrowUp className="size-4" />
          </Button>
          {songKey && (
            <Button
              variant={numbers ? "secondary" : "ghost"}
              size="icon-sm"
              className="sm:size-6"
              onClick={() => setNumbers((n) => !n)}
              aria-label={t("song.numbers")}
              title={t("song.numbers")}
            >
              <Hash className="size-4" />
            </Button>
          )}
          <span className="mx-1 h-4 w-px bg-border" />
          <span className={cn(perform && "hidden sm:inline")}>
            {t("song.capo")}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => setMyCapo((c) => Math.max(0, c - 1))}
            disabled={myCapo === 0}
            aria-label={t("song.capoDown")}
          >
            <Minus className="size-3.5" />
          </Button>
          <Badge
            variant="outline"
            className="min-w-6 justify-center font-mono"
            title={
              myCapo ? `${t("song.shapes")} ${shapesKey ?? ""}` : undefined
            }
          >
            {myCapo}
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => setMyCapo((c) => Math.min(11, c + 1))}
            disabled={myCapo === 11}
            aria-label={t("song.capoUp")}
          >
            <Plus className="size-3.5" />
          </Button>
          <span className="mx-1 h-4 w-px bg-border" />
          <span className={cn(perform && "hidden sm:inline")}>
            {t("song.key")}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => setSemitones((s) => s - 1)}
            aria-label={t("song.transposeDown")}
          >
            <Minus className="size-3.5" />
          </Button>
          <Badge
            variant="secondary"
            className={cn(
              "min-w-8 justify-center font-mono font-bold",
              semitones ? "bg-chord text-background" : "bg-chord-bg text-chord",
            )}
          >
            {shownKey ?? (semitones > 0 ? `+${semitones}` : semitones)}
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:size-6"
            onClick={() => setSemitones((s) => s + 1)}
            aria-label={t("song.transposeUp")}
          >
            <Plus className="size-3.5" />
          </Button>
          {(semitones !== resetSemis || myCapo !== resetCapo) && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="sm:size-6"
              onClick={() => {
                setSemitones(resetSemis);
                setMyCapo(resetCapo);
              }}
              aria-label={t("song.resetKey")}
              title={t("song.resetKey")}
            >
              <RotateCcw className="size-3.5" />
            </Button>
          )}
          {savePref && (dirty || saved) && (
            <Button
              variant={isSaved ? "ghost" : "secondary"}
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              disabled={isSaved || saving}
              onClick={() =>
                startSave(async () => {
                  await savePref(currentKey, currentCapo);
                  setSaved(
                    currentKey == null && currentCapo == null
                      ? null
                      : { key: currentKey, capo: currentCapo },
                  );
                })
              }
              title={t("song.saveMineHint")}
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : isSaved ? (
                <BookmarkCheck className="size-3.5" />
              ) : (
                <Bookmark className="size-3.5" />
              )}
              {isSaved ? t("song.savedMine") : t("song.saveMine")}
            </Button>
          )}
        </div>
      </div>

      {notes && (
        <p className="rounded-md border border-chord/30 bg-chord-bg px-3 py-2 font-mono text-[12px] leading-5 whitespace-pre-line text-foreground/90">
          {notes}
        </p>
      )}

      <div
        className={cn(
          "font-mono text-lyric",
          twoCols && "lg:columns-2 lg:gap-16",
        )}
        style={{ fontSize, lineHeight: 1.85 }}
      >
        {blocks(lines).map((block, bi) => (
          // Each stanza stays whole when the sheet flows into two columns.
          <div key={bi} className="break-inside-avoid pb-[1em]">
            {block.map(({ line, i }) => {
              if (line.kind === "comment")
                return (
                  <div
                    key={i}
                    className={cn("mt-4 mb-2 first:mt-0", bi === 0 && "mt-0")}
                  >
                    <span
                      className="inline-block rounded-full bg-chord-bg px-2.5 py-0.5 font-sans font-semibold tracking-[0.08em] text-chord uppercase"
                      style={{ fontSize: Math.max(10.5, fontSize * 0.72) }}
                    >
                      {line.tokens[0]?.text}
                    </span>
                  </div>
                );
              const hasChords = line.tokens.some((t) => t.chord);
              // A row of chords with no words under it (intro, turnaround): one spaced chord row.
              if (hasChords && line.tokens.every((t) => !t.text.trim()))
                return (
                  <div
                    key={i}
                    className="flex flex-wrap gap-x-[2.5ch] font-bold text-chord"
                  >
                    {line.tokens
                      .filter((t) => t.chord)
                      .map((t, j) => (
                        <span key={j}>
                          {numbers ? (
                            nashville(t.chord!, shapesKey)
                          ) : (
                            <ChordHover chord={t.chord!} />
                          )}
                        </span>
                      ))}
                  </div>
                );
              return (
                <div key={i} className="flex flex-wrap whitespace-pre">
                  {line.tokens.map((t, j) => (
                    <span key={j} className="inline-flex flex-col">
                      {hasChords && (
                        <span
                          className="font-bold text-chord"
                          style={{ height: fontSize * 1.2, lineHeight: 1.2 }}
                        >
                          {t.chord ? (
                            numbers ? (
                              nashville(t.chord, shapesKey)
                            ) : (
                              <ChordHover chord={t.chord} />
                            )
                          ) : (
                            ""
                          )}
                        </span>
                      )}
                      <span>{t.text || (t.chord ? " " : "")}</span>
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Split lines into stanzas: blank lines separate, a section label starts a new one. */
function blocks(lines: Line[]) {
  const out: { line: Line; i: number }[][] = [];
  let cur: { line: Line; i: number }[] = [];
  const flush = () => {
    if (cur.length) out.push(cur);
    cur = [];
  };
  lines.forEach((line, i) => {
    // A label followed by a blank line still belongs with the stanza under it.
    if (line.kind === "blank") {
      if (cur.every((c) => c.line.kind === "comment")) return;
      return flush();
    }
    if (line.kind === "comment") flush();
    cur.push({ line, i });
  });
  flush();
  return out;
}
