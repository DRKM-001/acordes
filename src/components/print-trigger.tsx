"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Printer, X } from "lucide-react";
import { useT } from "@/lib/i18n/client";

/** Floating controls for the paper view. `?auto=1` opens the print/PDF dialog as soon as the page is ready. */
export function PrintTrigger({ backHref }: { backHref?: string }) {
  const t = useT();
  const sp = useSearchParams();
  const auto = sp.get("auto") === "1";
  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => window.print(), 350);
    return () => window.clearTimeout(id);
  }, [auto]);
  return (
    <div className="print-fab">
      <button
        type="button"
        onClick={() => window.print()}
        title={t("print.save")}
        aria-label={t("print.save")}
      >
        <Printer size={18} />
        <span>PDF</span>
      </button>
      <button
        type="button"
        className="print-fab-icon"
        onClick={() =>
          backHref ? (window.location.href = backHref) : window.close()
        }
        title={t("filter.close")}
        aria-label={t("filter.close")}
      >
        <X size={18} />
      </button>
    </div>
  );
}
