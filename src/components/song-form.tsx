import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  return (
    <form action={action} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required defaultValue={song?.title ?? ""} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="artist">Artist</Label>
          <Input id="artist" name="artist" defaultValue={song?.artist ?? ""} />
        </div>
        <div className="grid grid-cols-3 gap-4 sm:col-span-2">
          <div className="space-y-2">
            <Label htmlFor="key">Key</Label>
            <Input id="key" name="key" placeholder="G" defaultValue={song?.key ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="capo">Capo</Label>
            <Input id="capo" name="capo" type="number" min={0} max={12} defaultValue={song?.capo ?? 0} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tempo">Tempo</Label>
            <Input id="tempo" name="tempo" type="number" min={20} max={300} placeholder="bpm" defaultValue={song?.tempo ?? ""} />
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="tags">Tags</Label>
          <Input id="tags" name="tags" placeholder="worship, spanish, upbeat" defaultValue={song?.tags?.join(", ") ?? ""} />
          <p className="text-xs text-muted-foreground">Comma-separated.</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Chords &amp; lyrics</Label>
        <Textarea
          id="content"
          name="content"
          rows={18}
          className="font-mono text-sm"
          placeholder={PLACEHOLDER}
          defaultValue={song?.content ?? ""}
        />
        <p className="text-xs text-muted-foreground">
          Put chords in square brackets right before the syllable: <code>[G]Amazing [C]grace</code>. Lines starting with <code>#</code> are section labels.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_public" value="on" defaultChecked={song?.is_public ?? true} className="size-4" />
        Visible to everyone
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
