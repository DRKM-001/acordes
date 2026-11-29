import { Container } from "@/components/container";
import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Song } from "@/lib/types";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const mine = sp.mine === "1";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let query = supabase
    .from("songs")
    .select("id, title, artist, key, capo, tags")
    .order("title", { ascending: true })
    .limit(200);
  if (q) query = query.or(`title.ilike.%${q}%,artist.ilike.%${q}%`);
  if (mine && user) query = query.eq("created_by", user.id);
  const { data: songs } = await query.returns<Pick<Song, "id" | "title" | "artist" | "key" | "capo" | "tags">[]>();

  return (
    <Container>
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{mine ? "My songs" : "Songs"}</h1>
          <p className="text-sm text-muted-foreground">{mine ? "Songs you've added." : "Every chord sheet in one place."}</p>
        </div>
        <form className="relative w-full sm:w-72">
          {mine && <input type="hidden" name="mine" value="1" />}
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search title or artist" className="pl-8" />
        </form>
      </div>

      {!songs?.length ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {q ? "No songs match that search." : "No songs yet."}{" "}
          <Button variant="link" className="px-1" render={<Link href="/songs/new" />}>Add the first one</Button>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {songs.map((s) => (
            <li key={s.id}>
              <Link href={`/songs/${s.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.title}</div>
                  {s.artist && <div className="truncate text-sm text-muted-foreground">{s.artist}</div>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {s.key && <Badge variant="secondary" className="font-mono">{s.key}</Badge>}
                  {!!s.capo && <Badge variant="outline">capo {s.capo}</Badge>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
    </Container>
  );
}
