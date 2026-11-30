import Link from "next/link";
import { Lock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

/**
 * An artist profile's songs. Members see every song (members-only ones marked with a lock) and
 * can add one; everyone else sees only the public songs (RLS decides).
 */
export async function ArtistSongs({
  orgId,
  canAdd,
}: {
  orgId: string;
  canAdd: boolean;
}) {
  const { t } = await getT();
  const supabase = await createClient();
  const { data: songs } = await supabase
    .from("songs")
    .select("id, title, key, capo, is_public")
    .eq("org_id", orgId)
    .order("title")
    .returns<
      {
        id: string;
        title: string;
        key: string | null;
        capo: number | null;
        is_public: boolean;
      }[]
    >();
  const list = songs ?? [];
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
          {t("artist.songs")} · {list.length}
        </h2>
        {canAdd && (
          <Button
            variant="ghost"
            size="xs"
            nativeButton={false}
            render={<Link href={`/songs/new?org=${orgId}`} />}
          >
            <Plus className="size-3.5" /> {t("artist.newSong")}
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center font-mono text-xs text-muted-foreground">
          {t("artist.noSongs")}
        </p>
      ) : (
        <ol className="divide-y rounded-lg border font-mono text-[13px]">
          {list.map((s, i) => (
            <li key={s.id}>
              <Link
                href={`/songs/${s.id}`}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
              >
                <span className="w-5 shrink-0 text-right text-muted-foreground/60 tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{s.title}</span>
                {!s.is_public && (
                  <Lock
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-label={t("artist.private")}
                  />
                )}
                {!!s.capo && (
                  <span className="text-xs text-muted-foreground">
                    {t("common.capo")} {s.capo}
                  </span>
                )}
                <span className="w-7 text-right text-xs font-bold text-chord">
                  {s.key ?? ""}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
