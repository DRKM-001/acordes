"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

const sub = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** Small pill shown when the device has no connection (so you know you're on the cached copy). */
export function OfflineBadge() {
  const online = useSyncExternalStore(sub, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded border border-chord/40 px-1.5 py-0.5 font-mono text-[10px] text-chord">
      <WifiOff className="size-3" /> offline
    </span>
  );
}
