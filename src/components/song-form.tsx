"use client";

import { useState } from "react";
import { Eye, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/container";
import { ChordPaper } from "@/components/chord-paper";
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

  return (
    <Container>
      <form action={action} className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Details */}
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle className="text-base">{heading}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t("editor.title")}</Label>
              <Input id="title" name="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="artist">{t("editor.artist")}</Label>
              <Input id="artist" name="artist" value={artist} onChange={(e) => setArtist(e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="key">{t("editor.key")}</Label>
                <Input id="key" name="key" placeholder="G" value={key} onChange={(e) => setKey(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capo">{t("editor.capo")}</Label>
                <Input id="capo" name="capo" type="number" min={0} max={12} value={capo} onChange={(e) => setCapo(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tempo">{t("editor.tempo")}</Label>
                <Input id="tempo" name="tempo" type="number" min={20} max={300} placeholder="bpm" defaultValue={song?.tempo ?? ""} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">{t("editor.tags")}</Label>
              <Input id="tags" name="tags" placeholder={t("editor.tagsPlaceholder")} defaultValue={song?.tags?.join(", ") ?? ""} />
              <p className="text-xs text-muted-foreground">{t("editor.tagsHint")}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_public" value="on" defaultChecked={song?.is_public ?? true} className="size-4" />
              {t("editor.visible")}
            </label>

            <div className="space-y-1.5 border-t pt-4 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">{t("editor.writingChords")}</p>
              <p>{t("editor.hint1")}</p>
              <code className="block rounded-md bg-muted px-2 py-1.5 font-mono">[G]Amazing [C]grace</code>
              <p>{t("editor.hint2")}</p>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-2 pt-1">
              <Button type="submit" className="w-full">{submitLabel}</Button>
              {footer}
            </div>
          </CardContent>
        </Card>

        {/* Paper */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border bg-background p-0.5">
              <Button type="button" size="sm" variant={mode === "write" ? "secondary" : "ghost"} onClick={() => setMode("write")}>
                <PenLine className="size-4" /> {t("editor.write")}
              </Button>
              <Button type="button" size="sm" variant={mode === "preview" ? "secondary" : "ghost"} onClick={() => setMode("preview")}>
                <Eye className="size-4" /> {t("editor.preview")}
              </Button>
            </div>
            <p className="truncate text-xs text-muted-foreground">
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
