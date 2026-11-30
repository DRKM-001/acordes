"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/** "+ Add member" button that opens the invite sheet. */
export function AddMemberSheet({
  children,
  defaultOpen = false,
}: {
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const t = useT();
  return (
    <Sheet
      title={t("orgPage.addMember")}
      defaultOpen={defaultOpen}
      trigger={
        <>
          <Plus className="size-4" /> {t("orgPage.addMember")}
        </>
      }
    >
      {children}
    </Sheet>
  );
}

/**
 * A button that opens a sheet (bottom on phones, centered on desktop).
 * Contents are server-rendered and passed as children.
 */
export function Sheet({
  title,
  trigger,
  triggerVariant = "default",
  triggerClassName,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  trigger: ReactNode;
  triggerVariant?: "default" | "ghost" | "outline";
  triggerClassName?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <>
      <Button
        size="sm"
        variant={triggerVariant}
        className={triggerClassName}
        onClick={() => setOpen(true)}
      >
        {trigger}
      </Button>
      <SheetPanel open={open} onClose={() => setOpen(false)} title={title}>
        {children}
      </SheetPanel>
    </>
  );
}

/** The sheet itself (bottom on phones, centered on desktop), controlled from outside. */
export function SheetPanel({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!mounted || !open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="relative max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl border bg-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl animate-sheet-up sm:animate-none sm:max-w-md sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
        <div className="space-y-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
