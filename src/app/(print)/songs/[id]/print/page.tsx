import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PrintSheet } from "@/components/print-sheet";
import { semitonesBetween } from "@/lib/chords";
import { getT } from "@/lib/i18n/server";
import type { Song } from "@/lib/types";

export async function generateMetadata({
  params,
}: PageProps<"/songs/[id]/print">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("songs")
    .select("title")
    .eq("id", id)
    .maybeSingle<{ title: string }>();
  return {
    title: data ? `${data.title} (PDF)` : "PDF",
    robots: { index: false },
  };
}

export default async function SongPrintPage({
  params,
  searchParams,
}: PageProps<"/songs/[id]/print">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("*")
    .eq("id", id)
    .maybeSingle<Song>();
  if (!song) notFound();
  const { t } = await getT();
  const key = typeof sp.key === "string" ? sp.key : null;
  const semitones = key ? semitonesBetween(song.key, key) : 0;
  const site = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io"
  ).replace(/^https?:\/\//, "");
  return (
    <Suspense>
      <PrintSheet
        song={song}
        semitones={semitones}
        keyLabel={t("filter.key")}
        capoLabel={t("common.capo")}
      />
      <footer className="print-footer">
        <span className="wordmark">♪ acordes</span>
        <span>
          {site}/songs/{song.id}
        </span>
      </footer>
    </Suspense>
  );
}
