"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Search-as-you-type: keeps `q` in the URL (so filters/letters/sharing still work) with a short debounce. */
export function SearchBox({
  initial,
  placeholder,
}: {
  initial: string;
  placeholder: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const timer = useRef<number | null>(null);
  const last = useRef(initial);

  function push(q: string) {
    if (q === last.current) return;
    last.current = q;
    const p = new URLSearchParams(sp.toString());
    if (q) p.set("q", q);
    else p.delete("q");
    p.delete("l"); // a text search clears the letter filter
    const qs = p.toString();
    start(() =>
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }),
    );
  }

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  return (
    <form
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (timer.current) window.clearTimeout(timer.current);
        push(value.trim());
      }}
    >
      {pending ? (
        <Loader2 className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      ) : (
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      )}
      <Input
        type="search"
        name="q"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className="h-8 pl-8 pr-8 text-sm [&::-webkit-search-cancel-button]:hidden"
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          if (timer.current) window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => push(v.trim()), 220);
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => {
            setValue("");
            push("");
          }}
          className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </form>
  );
}
