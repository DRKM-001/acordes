"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Remembers the browser's time zone in a cookie so server-rendered dates match the viewer's clock. */
export function TzCookie() {
  const router = useRouter();
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const cur = document.cookie.match(/(?:^|; )tz=([^;]*)/)?.[1];
      if (tz && decodeURIComponent(cur ?? "") !== tz) {
        document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
        if (cur) router.refresh(); // zone changed (travel): re-render with the new one
      }
    } catch {}
  }, [router]);
  return null;
}
