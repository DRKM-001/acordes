"use client";

import { useActionState, useState } from "react";
import { normalizeContent } from "@/lib/chords";
import { BackLink } from "@/components/back-link";
import { ChevronDown } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { SongActionState } from "@/app/(app)/songs/actions";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Container } from "@/components/container";
import { ChordPaper } from "@/components/chord-paper";
import { SheetDropzone, type ParsedSong } from "@/components/sheet-dropzone";
import { EnrichButton } from "@/components/enrich-button";
import type { Song } from "@/lib/types";
import { useT } from "@/lib/i18n/client";

const PLACEHOLDER = `# Verse 1
[G]Amazing grace, how [C]sweet the [G]sound
That saved a [D]wretch like [G]me

# Chorus
[C]My chains are [G]gone, I've been set [D]free`;

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {label}
    </Button>
  );
}

/** First lyric line with chords stripped — used when a sheet has no visible title. */
function firstLyricLine(content: string) {
  for (const raw of normalizeContent(content).split(/\r?\n/)) {
    const line = raw
      .replace(/\[[^\]]*\]/g, "")
      .replace(/[\/|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!/\p{L}/u.test(line) || raw.trim().startsWith("#")) continue;
    const words = line.split(" ").slice(0, 7).join(" ");
    return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
  }
  return "";
}

export function SongForm({
  action,
  song,
  heading,
  submitLabel = "Save song",
  aside,
  orgs = [],
  defaultOrgId = null,
  back,
}: {
  action: (
    prev: SongActionState,
    formData: FormData,
  ) => Promise<SongActionState>;
  /** Groups this user belongs to (non-personal). */
  orgs?: { id: string; name: string; kind?: "group" | "artist" }[];
  defaultOrgId?: string | null;
  song?: Partial<Song>;
  heading: string;
  submitLabel?: string;
  /** "‹ label" link above the heading. */
  back?: { href: string; label: string };
  /** Rendered under the save button, outside the main form (e.g. a delete form). */
  aside?: React.ReactNode;
}) {
  const t = useT();
  const [state, formAction] = useActionState(action, {} as SongActionState);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [content, setContent] = useState(song?.content ?? "");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [title, setTitle] = useState(song?.title ?? "");
  const [orgId, setOrgId] = useState(
    song ? (song.org_id ?? "") : (defaultOrgId ?? ""),
  );
  const orgKind = (id: string) => orgs.find((o) => o.id === id)?.kind;
  const defaultArtistOrg =
    !song && orgKind(defaultOrgId ?? "") === "artist"
      ? orgs.find((o) => o.id === defaultOrgId)
      : null;
  const [artist, setArtist] = useState(
    song?.artist ?? defaultArtistOrg?.name ?? "",
  );
  // New songs under an artist profile start members-only; groups and personal songs start public.
  const [isPublic, setIsPublic] = useState(
    song?.is_public ?? !defaultArtistOrg,
  );
  const [key, setKey] = useState(song?.key ?? "");
  const [capo, setCapo] = useState(String(song?.capo ?? 0));
  const [tempo, setTempo] = useState(
    song?.tempo != null ? String(song.tempo) : "",
  );
  const [timeSig, setTimeSig] = useState(song?.time_sig ?? "");
  const [tags, setTags] = useState(song?.tags?.join(", ") ?? "");
  const [inferred, setInferred] = useState<string[]>([]);
  const [scripture, setScripture] = useState(song?.scripture ?? "");
  const [ccli, setCcli] = useState(song?.ccli ?? "");
  const [refUrl, setRefUrl] = useState(song?.reference_url ?? "");
  const [notes, setNotes] = useState(song?.notes ?? "");
  const [moreOpen, setMoreOpen] = useState(
    !!(song?.scripture || song?.ccli || song?.reference_url || song?.notes),
  );

  function applyParsed(p: ParsedSong, { replace }: { replace: boolean }) {
    const fallback = p.title || firstLyricLine(p.content);
    if (fallback && !title) setTitle(fallback);
    if (p.artist && !artist) setArtist(p.artist);
    if (p.key && !key) setKey(p.key);
    if (p.capo != null && (capo === "" || capo === "0"))
      setCapo(String(p.capo));
    if (p.tempo != null && !tempo) setTempo(String(p.tempo));
    if (p.tags?.length) {
      setTags((cur) => {
        const have = new Set(
          cur
            .split(",")
            .map((x) => x.trim().toLowerCase())
            .filter(Boolean),
        );
        const merged = [...have, ...p.tags.filter((x) => !have.has(x))];
        return merged.join(", ");
      });
    }
    // A re-read replaces the sheet; a fresh read appends to whatever is there.
    if (p.content)
      setContent((c) =>
        replace || !c.trim() ? p.content : `${c.trimEnd()}\n\n${p.content}`,
      );
    if (p.scripture && !scripture) setScripture(p.scripture);
    if (p.ccli && !ccli) setCcli(p.ccli);
    if (p.reference_url && !refUrl) setRefUrl(p.reference_url);
    if (p.scripture || p.ccli || p.reference_url) setMoreOpen(true);
    setInferred(p.inferred ?? []);
    setMode("write");
  }

  const label =
    "font-mono text-[10.5px] font-semibold tracking-[0.14em] uppercase text-section";

  return (
    <Container>
      <form
        action={formAction}
        className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]"
      >
        {allowDuplicate && (
          <input type="hidden" name="allow_duplicate" value="1" />
        )}
        {/* Details */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          {back && <BackLink href={back.href} label={back.label} />}
          <h1 className="text-lg font-semibold tracking-tight">{heading}</h1>

          <div className="space-y-1.5">
            <Label htmlFor="title" className={label}>
              {t("editor.title")}
            </Label>
            <Input
              id="title"
              name="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="artist" className={label}>
              {t("editor.artist")}
            </Label>
            <Input
              id="artist"
              name="artist"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="key" className={label}>
                {t("editor.key")}
              </Label>
              <Input
                id="key"
                name="key"
                placeholder="G"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="h-8 font-mono text-sm font-bold text-chord"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capo" className={label}>
                {t("editor.capo")}
              </Label>
              <Input
                id="capo"
                name="capo"
                type="number"
                min={0}
                max={12}
                value={capo}
                onChange={(e) => setCapo(e.target.value)}
                className="h-8 font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tempo" className={label}>
                {t("editor.tempo")}
              </Label>
              <Input
                id="tempo"
                name="tempo"
                type="number"
                min={20}
                max={300}
                placeholder="bpm"
                value={tempo}
                onChange={(e) => setTempo(e.target.value)}
                className="h-8 font-mono text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="time_sig" className={label}>
                {t("editor.timeSig")}
              </Label>
              <select
                id="time_sig"
                name="time_sig"
                value={timeSig}
                onChange={(e) => setTimeSig(e.target.value)}
                className="h-8 w-full rounded-md border bg-background px-2 font-mono text-sm"
              >
                <option value="">—</option>
                {["4/4", "3/4", "6/8", "2/4", "12/8", "2/2", "5/4", "7/8"].map(
                  (x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tags" className={label}>
              {t("editor.tags")}
            </Label>
            <Input
              id="tags"
              name="tags"
              placeholder={t("editor.tagsPlaceholder")}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="h-8 font-mono text-sm"
            />
            <p className="font-mono text-[11px] text-muted-foreground">
              {t("editor.tagsHint")}
            </p>
          </div>
          {orgs.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="org_id" className={label}>
                {t("editor.publishAs")}
              </Label>
              <select
                id="org_id"
                name="org_id"
                value={orgId}
                onChange={(e) => {
                  const id = e.target.value;
                  setOrgId(id);
                  const o = orgs.find((x) => x.id === id);
                  if (!song && o?.kind === "artist") {
                    setIsPublic(false);
                    if (!artist.trim()) setArtist(o.name);
                  }
                }}
                className="h-8 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">{t("editor.orgNone")}</option>
                {[
                  ["org.groups", orgs.filter((o) => o.kind !== "artist")],
                  ["org.artists", orgs.filter((o) => o.kind === "artist")],
                ].map(([label, list]) =>
                  (list as typeof orgs).length ? (
                    <optgroup
                      key={label as string}
                      label={t(label as "org.groups")}
                    >
                      {(list as typeof orgs).map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null,
                )}
              </select>
              <p className="font-mono text-[11px] text-muted-foreground">
                {t("editor.orgHint")}
              </p>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_public"
              value="on"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="size-3.5 accent-foreground"
            />
            {t("editor.visible")}
          </label>

          {/* More metadata (collapsed by default) */}
          <div className="border-t pt-3">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              className={label + " flex w-full items-center justify-between"}
              aria-expanded={moreOpen}
            >
              {t("editor.more")}
              <ChevronDown
                className={
                  "size-3.5 transition-transform " +
                  (moreOpen ? "rotate-180" : "")
                }
              />
            </button>
            {/* always submit the values, even when collapsed */}
            {!moreOpen && (
              <>
                <input type="hidden" name="scripture" value={scripture} />
                <input type="hidden" name="ccli" value={ccli} />
                <input type="hidden" name="reference_url" value={refUrl} />
                <input type="hidden" name="notes" value={notes} />
              </>
            )}
            {moreOpen && (
              <div className="mt-3 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="scripture" className={label}>
                    {t("editor.scripture")}
                  </Label>
                  <Input
                    id="scripture"
                    name="scripture"
                    placeholder={t("editor.scripturePlaceholder")}
                    value={scripture}
                    onChange={(e) => setScripture(e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="grid grid-cols-[1fr_1.4fr] gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ccli" className={label}>
                      CCLI
                    </Label>
                    <Input
                      id="ccli"
                      name="ccli"
                      inputMode="numeric"
                      value={ccli}
                      onChange={(e) => setCcli(e.target.value)}
                      className="h-8 font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reference_url" className={label}>
                      {t("editor.link")}
                    </Label>
                    <Input
                      id="reference_url"
                      name="reference_url"
                      type="url"
                      inputMode="url"
                      placeholder="youtube.com/…"
                      value={refUrl}
                      onChange={(e) => setRefUrl(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="notes" className={label}>
                    {t("editor.notes")}
                  </Label>
                  <Textarea
                    id="notes"
                    name="notes"
                    rows={3}
                    placeholder={t("editor.notesPlaceholder")}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="font-mono text-[12px]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t pt-4">
            <p className={label}>{t("drop.title")}</p>
            <SheetDropzone onParsed={applyParsed} />
            <EnrichButton
              get={() => ({ title, artist, key, content })}
              onParsed={(p) => applyParsed(p, { replace: false })}
            />
            {inferred.length > 0 && (
              <p className="font-mono text-[11px] leading-5 text-muted-foreground">
                {t("drop.inferred")}{" "}
                <span className="text-foreground">{inferred.join(", ")}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t pt-4 font-mono text-[11px] leading-5 text-muted-foreground">
            <p className={label}>{t("editor.writingChords")}</p>
            <p>{t("editor.hint1")}</p>
            <p className="text-foreground">
              <span className="text-chord">[G]</span>Amazing{" "}
              <span className="text-chord">[C]</span>grace
            </p>
            <p>{t("editor.hint2")}</p>
          </div>

          {state.error && (
            <p className="font-mono text-[11px] text-destructive">
              {state.error}
            </p>
          )}
          {state.duplicate && !allowDuplicate && (
            <div className="space-y-2 rounded-md border border-chord/40 bg-chord-bg p-2.5 font-mono text-[11px] leading-5">
              <p>
                {t("editor.duplicate")}{" "}
                <Link
                  href={`/songs/${state.duplicate.id}`}
                  className="font-bold underline"
                >
                  {state.duplicate.title}
                </Link>
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setAllowDuplicate(true)}
              >
                {t("editor.saveAnyway")}
              </Button>
            </div>
          )}
          <div className="space-y-2">
            <SubmitButton label={submitLabel} />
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
                    (mode === m
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  {m === "write" ? t("editor.write") : t("editor.preview")}
                </button>
              ))}
            </div>
            <p className="truncate text-muted-foreground">
              {title || t("editor.untitled")}
              {artist ? ` · ${artist}` : ""}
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
      {aside && <div className="mt-2 lg:w-[260px]">{aside}</div>}
    </Container>
  );
}
