"use client";

import { useState } from "react";
import { Eye, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChordPaper } from "@/components/chord-paper";
import type { Song } from "@/lib/types";

const PLACEHOLDER = `# Verse 1
[G]Amazing grace, how [C]sweet the [G]sound
That saved a [D]wretch like [G]me

# Chorus
[C]My chains are [G]gone, I've been set [D]free`;

export function SongForm({
  action,
  song,
  error,
  submitLabel = "Save song",
}: {
  action: (formData: FormData) => Promise<void>;
  song?: Partial<Song>;
  error?: string | null;
  submitLabel?: string;
}) {
  const [content, setContent] = useState(song?.content ?? "");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [key, setKey] = useState(song?.key ?? "");
  const [capo, setCapo] = useState(String(song?.capo ?? 0));

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* Left: song details */}
      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="text-base">Song details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required defaultValue={song?.title ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="artist">Artist</Label>
            <Input id="artist" name="artist" defaultValue={song?.artist ?? ""} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="key">Key</Label>
              <Input id="key" name="key" placeholder="G" value={key} onChange={(e) => setKey(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capo">Capo</Label>
              <Input id="capo" name="capo" type="number" min={0} max={12} value={capo} onChange={(e) => setCapo(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tempo">Tempo</Label>
              <Input id="tempo" name="tempo" type="number" min={20} max={300} placeholder="bpm" defaultValue={song?.tempo ?? ""} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <Input id="tags" name="tags" placeholder="worship, spanish, upbeat" defaultValue={song?.tags?.join(", ") ?? ""} />
            <p className="text-xs text-muted-foreground">Comma-separated.</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_public" value="on" defaultChecked={song?.is_public ?? true} className="size-4" />
            Visible to everyone
          </label>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full">{submitLabel}</Button>
        </CardContent>
      </Card>

      {/* Right: writing paper */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border bg-muted p-0.5">
            <Button
              type="button"
              size="sm"
              variant={mode === "write" ? "secondary" : "ghost"}
              className={mode === "write" ? "bg-background shadow-sm" : ""}
              onClick={() => setMode("write")}
            >
              <PenLine className="size-4" /> Write
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "preview" ? "secondary" : "ghost"}
              className={mode === "preview" ? "bg-background shadow-sm" : ""}
              onClick={() => setMode("preview")}
            >
              <Eye className="size-4" /> Preview
            </Button>
          </div>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Chords in brackets before the syllable: <code>[G]Amazing [C]grace</code> · <code>#</code> lines are section labels
          </p>
        </div>

        {/* Always keep the textarea in the DOM so the form submits it */}
        <ChordPaper
          name="content"
          value={content}
          onChange={setContent}
          placeholder={PLACEHOLDER}
          mode={mode}
          songKey={key || null}
          capo={capo === "" ? null : Number(capo)}
        />
      </div>
    </form>
  );
}
