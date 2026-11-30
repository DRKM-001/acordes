"use client";

import { useEffect } from "react";
import { showToast } from "@/components/toast";

/** After a save that redirects with ?saved=1: show a "✓ Guardado" toast once and clean the URL. */
export function SavedFlash({ message }: { message: string }) {
  useEffect(() => {
    showToast({ message: `✓ ${message}` }, 2500);
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState(null, "", url.toString());
  }, [message]);
  return null;
}
