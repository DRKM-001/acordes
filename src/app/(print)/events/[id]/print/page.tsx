import { notFound } from "next/navigation";
import { getTz } from "@/lib/tz-server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PrintSheet } from "@/components/print-sheet";
import { semitonesBetween } from "@/lib/chords";
import { formatWhen, loadProgram } from "@/lib/events";
import { getT } from "@/lib/i18n/server";
import type { Event } from "@/lib/types";

export async function generateMetadata({
  params,
}: PageProps<"/events/[id]/print">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("name")
    .eq("id", id)
    .maybeSingle<{ name: string }>();
  return {
    title: data ? `${data.name} (PDF)` : "PDF",
    robots: { index: false },
  };
}

/** Whole event program as one printable document: a cover with the running order, then one sheet per song. */
export default async function EventPrintPage({
  params,
}: PageProps<"/events/[id]/print">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: event }, program] = await Promise.all([
    supabase
      .from("events")
      .select("id, name, starts_at, place")
      .eq("id", id)
      .maybeSingle<Pick<Event, "id" | "name" | "starts_at" | "place">>(),
    loadProgram(supabase, id),
  ]);
  if (!event) notFound();
  const { t, locale } = await getT();
  const tz = await getTz();
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";
  const site = base.replace(/^https?:\/\//, "");
  const when = formatWhen(event.starts_at, locale, tz);

  return (
    <Suspense>
      <section className="print-song">
        <header className="print-head">
          <h1>{event.name}</h1>
          <div className="print-meta">
            {when && <span>{when}</span>}
            {event.place && <span>{event.place}</span>}
            <span>
              {program.length} {t("col.songs").toLowerCase()}
            </span>
          </div>
        </header>
        <ol className="print-toc">
          {program.map((p, i) => {
            const newGroup =
              p.setlist &&
              (i === 0 || program[i - 1].setlist?.id !== p.setlist.id);
            return (
              <li key={`${p.song.id}-${i}`}>
                {newGroup && (
                  <div
                    style={{
                      marginTop: i === 0 ? 0 : "0.6em",
                      fontSize: "0.72em",
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      color: "var(--paper-muted)",
                    }}
                  >
                    {p.setlist!.name}
                  </div>
                )}
                <span className="print-num">{i + 1}.</span> {p.song.title}
                {p.song.artist && (
                  <span style={{ color: "var(--paper-muted)" }}>
                    {" "}
                    — {p.song.artist}
                  </span>
                )}
                <span
                  style={{
                    float: "right",
                    fontWeight: 700,
                    color: "var(--paper-chord)",
                  }}
                >
                  {p.key ?? ""}
                </span>
              </li>
            );
          })}
        </ol>
        <footer className="print-footer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="print-logo"
            src="/brand/svg/logo-horizontal-light.svg"
            alt="acordes"
          />
          <span>
            {event.name} · {site}
          </span>
        </footer>
      </section>
      {program.map((p, i) => (
        <PrintSheet
          key={`${p.song.id}-${i}`}
          song={p.song}
          number={i + 1}
          semitones={semitonesBetween(p.song.key, p.key)}
          keyLabel={t("filter.key")}
          capoLabel={t("common.capo")}
          url={`${base}/songs/${p.song.id}`}
          footer={`${event.name} · ${i + 1}/${program.length}`}
        />
      ))}
    </Suspense>
  );
}
