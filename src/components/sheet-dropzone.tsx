"use client";

import { useCallback, useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";

export type ParsedSong = {
  title: string | null;
  artist: string | null;
  key: string | null;
  capo: number | null;
  tempo: number | null;
  tags: string[];
  content: string;
  scripture: string | null;
  ccli: string | null;
  reference_url: string | null;
  inferred: string[];
};

const MAX_EDGE = 1600;

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

export function SheetDropzone({ onParsed }: { onParsed: (song: ParsedSong, opts: { replace: boolean }) => void }) {
  const t = useT();
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readCount, setReadCount] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const parse = useCallback(async (list: File[], replace = false) => {
    if (!list.length) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      for (const f of list) fd.append("images", await shrink(f), f.name.replace(/\.[^.]+$/, "") + ".jpg");
      const res = await fetch("/api/parse-song", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      onParsed(data as ParsedSong, { replace });
      setReadCount((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }, [onParsed]);

  // Adding images starts reading right away (all pages dropped together go as one song).
  const addFiles = useCallback((list: FileList | File[]) => {
    const imgs = Array.from(list).filter((f) => f.type.startsWith("image/")).slice(0, 8);
    if (!imgs.length) return;
    setFiles(imgs);
    setError(null);
    setReadCount(0);
    void parse(imgs, false);
  }, [parse]);

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) addFiles(e.dataTransfer.files); }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-5 text-center transition-colors",
          over ? "border-chord bg-chord-bg" : "border-border hover:border-foreground/40 hover:bg-muted/40",
          busy && "pointer-events-none opacity-60"
        )}
      >
        <ImagePlus className="size-4 text-muted-foreground" />
        <p className="font-mono text-[11px] leading-4 text-muted-foreground">{t("drop.hint")}</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
        />
      </div>

      {files.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <li key={i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={URL.createObjectURL(f)} alt="" className="size-12 rounded-md border object-cover" />
              {!busy && <button
                type="button"
                onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                className="absolute -top-1.5 -right-1.5 rounded-full border bg-background p-0.5 text-muted-foreground hover:text-foreground"
                aria-label={t("drop.remove")}
              >
                <X className="size-3" />
              </button>}
            </li>
          ))}
        </ul>
      )}

      {busy && (
        <p className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> {t("drop.parsing")}
        </p>
      )}
      {error && !busy && (
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] text-destructive">{error}</p>
          {files.length > 0 && (
            <Button type="button" size="xs" variant="outline" onClick={() => void parse(files, readCount > 0)}>
              {t("drop.retry")}
            </Button>
          )}
        </div>
      )}
      {!busy && !error && files.length > 0 && readCount > 0 && (
        <div className="flex gap-1.5">
          <Button type="button" size="xs" variant="outline" className="flex-1" onClick={() => void parse(files, true)}>
            <RefreshCw className="size-3" /> {t("drop.reread")}
          </Button>
          <Button type="button" size="xs" variant="ghost" className="text-muted-foreground" onClick={() => { setFiles([]); setReadCount(0); }} aria-label={t("drop.clear")}>
            <Trash2 className="size-3" /> {t("drop.clear")}
          </Button>
        </div>
      )}
    </div>
  );
}
