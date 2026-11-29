"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";

export type Facet = { value: string; count: number };

export type FilterState = {
  key: string;
  tags: string[];
  artist: string;
  capo: boolean;
  mine: boolean;
};

type Props = {
  keys: Facet[];
  tags: Facet[];
  artists: Facet[];
  state: FilterState;
  signedIn: boolean;
  total: number;
  shown: number;
  /** The search form, rendered on the same row as the filter button. */
  children?: React.ReactNode;
};

export function SongFilter({
  keys,
  tags,
  artists,
  state,
  signedIn,
  total,
  shown,
  children,
}: Props) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const mobile = useIsMobile();

  // On phones the panel is a bottom sheet: lock the page behind it so taps/scrolls stay in the sheet.
  useEffect(() => {
    if (!(open && mobile)) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevTouch = html.style.touchAction;
    html.style.overflow = "hidden";
    html.style.touchAction = "none";
    return () => {
      html.style.overflow = prevOverflow;
      html.style.touchAction = prevTouch;
    };
  }, [open, mobile]);

  const active =
    (state.key ? 1 : 0) +
    state.tags.length +
    (state.artist ? 1 : 0) +
    (state.capo ? 1 : 0) +
    (state.mine ? 1 : 0);

  function apply(mut: (p: URLSearchParams) => void) {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    const qs = p.toString();
    startTransition(() =>
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }),
    );
  }
  const setOne = (name: string, value: string) =>
    apply((p) =>
      p.get(name) === value || !value ? p.delete(name) : p.set(name, value),
    );
  const toggleTag = (tag: string) =>
    apply((p) => {
      const cur = p.getAll("tag");
      p.delete("tag");
      (cur.includes(tag)
        ? cur.filter((x) => x !== tag)
        : [...cur, tag]
      ).forEach((x) => p.append("tag", x));
    });
  const toggleFlag = (name: string) =>
    apply((p) => (p.get(name) ? p.delete(name) : p.set(name, "1")));
  const clearAll = () =>
    apply((p) => ["k", "tag", "a", "capo", "mine"].forEach((n) => p.delete(n)));

  const chip = (on: boolean) =>
    cn(
      "rounded px-1.5 py-0.5 font-mono text-xs transition-colors",
      on
        ? "bg-foreground text-background"
        : "text-muted-foreground hover:bg-muted hover:text-foreground",
    );

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs transition-colors",
            open || active
              ? "border-foreground/40 text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <SlidersHorizontal className="size-3.5" />
          <span className="hidden sm:inline">{t("filter.title")}</span>
          {active > 0 && (
            <span className="rounded bg-foreground px-1 text-[10px] leading-4 text-background tabular-nums">
              {active}
            </span>
          )}
        </button>
      </div>

      {(active > 0 || total > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          {state.key && (
            <Active
              label={`${t("filter.key")} ${state.key}`}
              onClear={() => setOne("k", state.key)}
            />
          )}
          {state.tags.map((tg) => (
            <Active key={tg} label={`#${tg}`} onClear={() => toggleTag(tg)} />
          ))}
          {state.artist && (
            <Active
              label={state.artist}
              onClear={() => setOne("a", state.artist)}
            />
          )}
          {state.capo && (
            <Active
              label={t("filter.withCapo")}
              onClear={() => toggleFlag("capo")}
            />
          )}
          {state.mine && (
            <Active
              label={t("filter.mine")}
              onClear={() => toggleFlag("mine")}
            />
          )}
          {active > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="px-1 text-muted-foreground hover:text-foreground"
            >
              {t("filter.clear")}
            </button>
          )}
          <span className="ml-auto text-muted-foreground/70 tabular-nums">
            {active ? `${shown} / ${total}` : total}
          </span>
        </div>
      )}

      {open &&
        portal(
          mobile,
          <>
            {/* Mobile backdrop */}
            <button
              type="button"
              aria-label={t("filter.close")}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] sm:hidden"
            />
            <div
              className={cn(
                "z-50 space-y-3 border bg-background p-3",
                // mobile: slide-up sheet
                "fixed inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto overscroll-contain rounded-t-2xl shadow-2xl [touch-action:pan-y]",
                "pb-[calc(0.75rem+env(safe-area-inset-bottom))] animate-sheet-up",
                // desktop: inline panel
                "sm:static sm:max-h-none sm:animate-none sm:rounded-lg sm:pb-3 sm:shadow-none",
              )}
            >
              <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-muted-foreground/30 sm:hidden" />
              <div className="flex items-center justify-between sm:hidden">
                <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                  {t("filter.title")}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {shown} / {total}
                </span>
              </div>
              {signedIn && (
                <Group label={t("filter.show")}>
                  <button
                    type="button"
                    onClick={() => toggleFlag("mine")}
                    className={chip(state.mine)}
                  >
                    {t("filter.mine")}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlag("capo")}
                    className={chip(state.capo)}
                  >
                    {t("filter.withCapo")}
                  </button>
                </Group>
              )}
              {!signedIn && (
                <Group label={t("filter.show")}>
                  <button
                    type="button"
                    onClick={() => toggleFlag("capo")}
                    className={chip(state.capo)}
                  >
                    {t("filter.withCapo")}
                  </button>
                </Group>
              )}
              {keys.length > 0 && (
                <Group label={t("filter.key")}>
                  {keys.map((k) => (
                    <button
                      key={k.value}
                      type="button"
                      onClick={() => setOne("k", k.value)}
                      className={chip(state.key === k.value)}
                    >
                      <span
                        className={
                          state.key === k.value ? "" : "font-bold text-chord"
                        }
                      >
                        {k.value}
                      </span>
                      <Count n={k.count} />
                    </button>
                  ))}
                </Group>
              )}
              {tags.length > 0 && (
                <Group label={t("filter.tags")}>
                  {tags.map((tg) => (
                    <button
                      key={tg.value}
                      type="button"
                      onClick={() => toggleTag(tg.value)}
                      className={chip(state.tags.includes(tg.value))}
                    >
                      {tg.value}
                      <Count n={tg.count} />
                    </button>
                  ))}
                </Group>
              )}
              {artists.length > 0 && (
                <Group label={t("filter.artist")}>
                  {artists.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setOne("a", a.value)}
                      className={chip(state.artist === a.value)}
                    >
                      {a.value}
                      <Count n={a.count} />
                    </button>
                  ))}
                </Group>
              )}
              <div className="flex gap-2 pt-1 sm:hidden">
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={!active}
                  className="h-10 flex-1 rounded-md border font-mono text-sm text-muted-foreground disabled:opacity-40"
                >
                  {t("filter.clear")}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-10 flex-1 rounded-md bg-foreground font-mono text-sm text-background"
                >
                  {t("filter.done")}
                </button>
              </div>
            </div>
          </>,
        )}
    </div>
  );
}

const MQ = "(max-width: 639px)";
const subscribeMQ = (cb: () => void) => {
  const m = window.matchMedia(MQ);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
function useIsMobile() {
  return useSyncExternalStore(
    subscribeMQ,
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}
function portal(mobile: boolean, node: React.ReactElement) {
  return mobile ? createPortal(node, document.body) : node;
}

function Group({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-1 gap-y-1">
      <span className="mr-1 w-14 shrink-0 font-mono text-[10px] tracking-wider text-muted-foreground/70 uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-1 opacity-50 tabular-nums">{n}</span>;
}

function Active({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-1 text-foreground hover:bg-muted/70"
    >
      {label}
      <X className="size-3 opacity-60" />
    </button>
  );
}
