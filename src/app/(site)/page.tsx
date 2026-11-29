import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const letter = typeof sp.l === "string" && /^[A-Z]$/i.test(sp.l) ? sp.l.toUpperCase() : "";

  const { t } = await getT();
  const supabase = await createClient();
  let query = supabase
    .from("songs")
    .select("id, title, artist, key, capo, tags")
    .order("title", { ascending: true })
    .limit(500);
  if (q) query = query.or(`title.ilike.%${q}%,artist.ilike.%${q}%,tags.cs.{${q}}`);
  if (letter) query = query.ilike("title", `${letter}%`);
  const { data: songs } = await query.returns<Pick<Song, "id" | "title" | "artist" | "key" | "capo" | "tags">[]>();

  const href = (l: string) => (l ? `/?l=${l}` : "/");

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("home.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("home.subtitle")}</p>
          </div>
          <form className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder={t("home.search")} className="h-8 pl-8 text-sm" />
          </form>
        </div>

        {/* A–Z chooser */}
        <nav aria-label={t("home.filterByLetter")} className="flex flex-wrap gap-0.5 font-mono text-xs">
          <Link
            href="/"
            className={cn(
              "rounded px-1.5 py-0.5 hover:bg-muted hover:text-foreground",
              !letter && !q ? "bg-foreground text-background hover:bg-foreground hover:text-background" : "text-muted-foreground"
            )}
          >
            {t("home.all")}
          </Link>
          {LETTERS.map((l) => (
            <Link
              key={l}
              href={href(l)}
              className={cn(
                "w-6 rounded py-0.5 text-center hover:bg-muted hover:text-foreground",
                letter === l ? "bg-foreground text-background hover:bg-foreground hover:text-background" : "text-muted-foreground"
              )}
            >
              {l}
            </Link>
          ))}
        </nav>

        {!songs?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {q || letter ? t("home.noMatch") : t("home.none")}{" "}
            {!q && !letter && (
              <Button variant="link" size="xs" className="px-1" nativeButton={false} render={<Link href="/songs/new" />}>
                {t("home.addFirst")}
              </Button>
            )}
          </div>
        ) : (
          <ol className="divide-y font-mono text-[13px]">
            {songs.map((s, i) => (
              <li key={s.id}>
                <Link
                  href={`/songs/${s.id}`}
                  className="flex items-baseline gap-3 px-2 py-1.5 transition-colors hover:bg-muted/50"
                >
                  <span className="w-6 shrink-0 text-right text-muted-foreground/60 tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-foreground">{s.title}</span>
                    {s.artist && <span className="text-muted-foreground"> — {s.artist}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    {!!s.capo && <span>{t("common.capo")} {s.capo}</span>}
                    <span className="w-6 text-right font-bold text-chord">{s.key ?? ""}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Container>
  );
}
