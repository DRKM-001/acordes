"use client";

import { useSyncExternalStore } from "react";

/** Minimal app-wide toast with an optional action ("Deshacer"). One at a time. */
type ToastData = {
  id: number;
  message: string;
  action?: { label: string; run: () => void | Promise<void> };
};

let current: ToastData | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(t: Omit<ToastData, "id">, ms = 5000) {
  current = { ...t, id: Date.now() };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    current = null;
    emit();
  }, ms);
  emit();
}

function dismiss() {
  if (timer) clearTimeout(timer);
  current = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function Toaster() {
  const t = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  if (!t) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex items-center gap-4 rounded-full bg-foreground py-2 pr-2 pl-4 text-sm text-background shadow-lg">
        <span>{t.message}</span>
        {t.action && (
          <button
            type="button"
            onClick={() => {
              const run = t.action!.run;
              dismiss();
              void run();
            }}
            className="rounded-full px-3 py-1 font-semibold underline-offset-4 hover:underline"
          >
            {t.action.label}
          </button>
        )}
      </div>
    </div>
  );
}
