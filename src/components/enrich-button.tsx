"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import type { ParsedSong } from "@/components/sheet-dropzone";

/** "Complete details from the text": asks the model to fill artist/key/tags/scripture/CCLI from what's written. */
export function EnrichButton({
  get,
  onParsed,
}: {
  get: () => { title: string; artist: string; key: string; content: string };
  onParsed: (p: ParsedSong) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/enrich-song", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(get()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      onParsed(data as ParsedSong);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={run}
        disabled={busy}
        className="w-full"
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Sparkles className="size-3.5" />
        )}
        {busy ? t("enrich.working") : t("enrich.button")}
      </Button>
      <p className="font-mono text-[10.5px] leading-4 text-muted-foreground">
        {t("enrich.hint")}
      </p>
      {error && (
        <p className="font-mono text-[11px] text-destructive">{error}</p>
      )}
    </div>
  );
}
