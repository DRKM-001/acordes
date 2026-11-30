import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { mergeSongs } from "./actions";
import type { Song } from "@/lib/types";

export const metadata = { title: "Duplicates" };

type Row = Pick<
  Song,
  | "id"
  | "title"
  | "artist"
  | "key"
  | "tags"
  | "content"
  | "scripture"
  | "ccli"
  | "created_at"
>;

const fold = (x: string) =>
  x
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** How "complete" a copy is — used to suggest the keeper. */
const score = (s: Row) =>
  (s.artist ? 2 : 0) +
  (s.key ? 1 : 0) +
  (s.tags?.length ?? 0) +
  (s.scripture ? 1 : 0) +
  (s.ccli ? 1 : 0) +
  Math.min(5, Math.floor((s.content?.length ?? 0) / 300));

export default async function DuplicatesPage({
  searchParams,
}: PageProps<"/manage/duplicates">) {
  const sp = await searchParams;
  const merged = typeof sp.merged === "string" ? Number(sp.merged) : 0;
  const error = typeof sp.error === "string" ? sp.error : null;
  const { t } = await getT();
  const supabase = await createClient();
  const { data: songs } = await supabase
    .from("songs")
    .select(
      "id, title, artist, key, tags, content, scripture, ccli, created_at",
    )
    .order("created_at")
    .returns<Row[]>();

  const groups = new Map<string, Row[]>();
  for (const s of songs ?? []) {
    const k = fold(s.title);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  const dupeGroups = [...groups.values()].filter((g) => g.length > 1);

  return (
    <Container className="max-w-3xl">
      <div className="space-y-6">
        <BackLink
          href="/manage"
          label={t("manager.mySongs")}
          className="-mb-4"
        />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("dupes.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("dupes.subtitle")}</p>
        </div>
        {merged > 0 && (
          <p className="font-mono text-xs text-muted-foreground">
            {t("dupes.merged", { n: merged })}
          </p>
        )}
        {error && <p className="font-mono text-xs text-destructive">{error}</p>}

        {!dupeGroups.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("dupes.none")}
          </div>
        ) : (
          dupeGroups.map((g) => {
            const best = [...g].sort(
              (a, b) =>
                score(b) - score(a) || a.created_at.localeCompare(b.created_at),
            )[0];
            return (
              <form
                key={g[0].id}
                action={mergeSongs}
                className="space-y-2 rounded-lg border p-4"
              >
                <div className="font-semibold tracking-tight">{g[0].title}</div>
                <ul className="divide-y rounded-md border font-mono text-[13px]">
                  {g.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center gap-3 px-3 py-2"
                    >
                      <input
                        type="radio"
                        name="keeper"
                        value={s.id}
                        defaultChecked={s.id === best.id}
                        className="accent-primary"
                      />
                      <input type="hidden" name="dupe" value={s.id} />
                      <Link
                        href={`/songs/${s.id}`}
                        className="min-w-0 flex-1 truncate hover:underline"
                      >
                        {s.title}
                        {s.artist && (
                          <span className="text-muted-foreground">
                            {" "}
                            — {s.artist}
                          </span>
                        )}
                      </Link>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {s.key ?? "—"} ·{" "}
                        {(s.content?.length ?? 0).toLocaleString()}{" "}
                        {t("dupes.chars")} · {s.created_at.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {t("dupes.hint")}
                  </p>
                  <ConfirmSubmit size="sm" message={t("dupes.confirm")}>
                    {t("dupes.merge")}
                  </ConfirmSubmit>
                </div>
              </form>
            );
          })
        )}
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/manage" />}
        >
          ← {t("manager.mySongs")}
        </Button>
      </div>
    </Container>
  );
}
