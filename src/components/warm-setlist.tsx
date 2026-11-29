"use client";

import { useEffect } from "react";
import { warmPages } from "@/components/sw-register";

/** Invisible: when a set list/event page opens, pre-cache its play pages for offline use. */
export function WarmPages({ urls }: { urls: string[] }) {
  const key = urls.join("|");
  useEffect(() => {
    if (key) warmPages(key.split("|"));
  }, [key]);
  return null;
}
