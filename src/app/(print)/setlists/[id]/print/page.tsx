import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PrintSheet } from "@/components/print-sheet";
import { semitonesBetween } from "@/lib/chords";
import { getT } from "@/lib/i18n/server";
import type { Setlist, SetlistSong, Song } from "@/lib/types";

type Item = SetlistSong & { songs: Song };

export async function generateMetadata({
  params,
}: PageProps<"/setlists/[id]/print">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("setlists")
    .select("name")
    .eq("id", id)
    .maybeSingle<{ name: string }>();
  return {
    title: data ? `${data.name} (PDF)` : "PDF",
    robots: { index: false },
  };
}

export default async function SetlistPrintPage({
  params,
}: PageProps<"/setlists/[id]/print">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: setlist }, { data: items }] = await Promise.all([
    supabase
      .from("setlists")
      .select("id, name, event_date")
      .eq("id", id)
      .maybeSingle<Pick<Setlist, "id" | "name" | "event_date">>(),
    supabase
      .from("setlist_songs")
      .select("setlist_id, song_id, position, key_override, songs(*)")
      .eq("setlist_id", id)
      .order("position")
      .returns<Item[]>(),
  ]);
  if (!setlist) notFound();
  const { t } = await getT();
  const songs = (items ?? []).filter((i) => i.songs);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";
  const site = base.replace(/^https?:\/\//, "");
  return (
    <Suspense>
      <section className="print-song">
        <header className="print-head">
          <h1>{setlist.name}</h1>
          <div className="print-meta">
            {setlist.event_date && <span>{setlist.event_date}</span>}
            <span>
              {songs.length} {t("col.songs").toLowerCase()}
            </span>
          </div>
        </header>
        <ol className="print-toc">
          {songs.map((it, i) => (
            <li key={it.song_id}>
              <span className="print-num">{i + 1}.</span> {it.songs.title}
              {it.songs.artist && (
                <span style={{ color: "var(--paper-muted)" }}>
                  {" "}
                  — {it.songs.artist}
                </span>
              )}
              <span
                style={{
                  float: "right",
                  fontWeight: 700,
                  color: "var(--paper-chord)",
                }}
              >
                {it.key_override ?? it.songs.key ?? ""}
              </span>
            </li>
          ))}
        </ol>
        <footer className="print-footer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="print-logo"
            src="/brand/svg/logo-horizontal-light.svg"
            alt="acordes"
          />
          <span>
            {setlist.name} · {site}
          </span>
        </footer>
      </section>
      {songs.map((it, i) => (
        <PrintSheet
          key={it.song_id}
          song={it.songs}
          number={i + 1}
          semitones={semitonesBetween(it.songs.key, it.key_override)}
          keyLabel={t("filter.key")}
          capoLabel={t("common.capo")}
          url={`${base}/songs/${it.songs.id}`}
          footer={`${setlist.name} · ${i + 1}/${songs.length}`}
        />
      ))}
    </Suspense>
  );
}
