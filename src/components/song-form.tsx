"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Container } from "@/components/container";
import { ChordPaper } from "@/components/chord-paper";
import { SheetDropzone, type ParsedSong } from "@/components/sheet-dropzone";
import type { Song } from "@/lib/types";
import { useT } from "@/lib/i18n/client";

const PLACEHOLDER = `# Verse 1
[G]Amazing grace, how [C]sweet the [G]sound
That saved a [D]wretch like [G]me

# Chorus
[C]My chains are [G]gone, I've been set [D]free`;

export function SongForm({
  action,
  song,
  error,
  heading,
  submitLabel = "Save song",
  footer,
}: {
  action: (formData: FormData) => Promise<void>;
  song?: Partial<Song>;
  error?: string | null;
  heading: string;
  submitLabel?: string;
  footer?: React.ReactNode;
}) {
  const t = useT();
  const [content, setContent] = useState(song?.content ?? "");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [title, setTitle] = useState(song?.title ?? "");
  const [artist, setArtist] = useState(song?.artist ?? "");
  const [key, setKey] = useState(song?.key ?? "");
  const [capo, setCapo] = useState(String(song?.capo ?? 0));
  const [tempo, setTempo] = useState(song?.tempo != null ? String(song.tempo) : "");

  function applyParsed(p: ParsedSong) {
    if (p.title && !title) setTitle(p.title);
    if (p.artist && !artist) setArtist(p.artist);
    if (p.key && !key) setKey(p.key);
    if (p.capo != null && (capo === "" || capo === "0")) setCapo(String(p.capo));
    if (p.tempo != null && !tempo) setTempo(String(p.tempo));
    if (p.content) setContent((c) => (c.trim() ? `${c.trimEnd()}\n\n${p.content}` : p.content));
    setMode("write");
  }

  const label = "font-mono text-[10.5px] font-semibold tracking-[0.14em] uppercase text-section";

  return (
    <Container>
      <form action={action} className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Details */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <h1 className="text-lg font-semibold tracking-tight">{heading}</h1>

          <div className="space-y-1.5">
            <Label htmlFor="title" className={label}>{t("editor.title")}</Label>
            <Input id="title" name="title" required value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="artist" className={label}>{t("editor.artist")}</Label>
            <Input id="artist" name="artist" value={artist} onChange={(e) => setArtist(e.target.value)} className="h-8 text-sm" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="key" className={label}>{t("editor.key")}</Label>
              <Input id="key" name="key" placeholder="G" value={key} onChange={(e) => setKey(e.target.value)} className="h-8 font-mono text-sm font-bold text-chord" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capo" className={label}>{t("editor.capo")}</Label>
              <Input id="capo" name="capo" type="number" min={0} max={12} value={capo} onChange={(e) => setCapo(e.target.value)} className="h-8 font-mono text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tempo" className={label}>{t("editor.tempo")}</Label>
              <Input id="tempo" name="tempo" type="number" min={20} max={300} placeholder="bpm" value={tempo} onChange={(e) => setTempo(e.target.value)} className="h-8 font-mono text-sm" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tags" className={label}>{t("editor.tags")}</Label>
            <Input id="tags" name="tags" placeholder={t("editor.tagsPlaceholder")} defaultValue={song?.tags?.join(", ") ?? ""} className="h-8 font-mono text-sm" />
            <p className="font-mono text-[11px] text-muted-foreground">{t("editor.tagsHint")}</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_public" value="on" defaultChecked={song?.is_public ?? true} className="size-3.5 accent-foreground" />
            {t("editor.visible")}
          </label>

          <div className="space-y-2 border-t pt-4">
            <p className={label}>{t("drop.title")}</p>
            <SheetDropzone onParsed={applyParsed} />
          </div>

          <div className="space-y-1.5 border-t pt-4 font-mono text-[11px] leading-5 text-muted-foreground">
            <p className={label}>{t("editor.writingChords")}</p>
            <p>{t("editor.hint1")}</p>
            <p className="text-foreground"><span className="text-chord">[G]</span>Amazing <span className="text-chord">[C]</span>grace</p>
            <p>{t("editor.hint2")}</p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Button type="submit" size="sm" className="w-full">{submitLabel}</Button>
            {footer}
          </div>
        </aside>

        {/* Paper */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 font-mono text-xs">
            <div className="flex gap-0.5">
              {(["write", "preview"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={
                    "rounded px-2 py-0.5 transition-colors " +
                    (mode === m ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  {m === "write" ? t("editor.write") : t("editor.preview")}
                </button>
              ))}
            </div>
            <p className="truncate text-muted-foreground">
              {title || t("editor.untitled")}{artist ? ` · ${artist}` : ""}
            </p>
          </div>
          <ChordPaper
            name="content"
            value={content}
            onChange={setContent}
            placeholder={PLACEHOLDER}
            mode={mode}
            title={title}
            artist={artist}
            songKey={key || null}
            capo={capo === "" ? null : Number(capo)}
          />
        </div>
      </form>
    </Container>
  );
}
