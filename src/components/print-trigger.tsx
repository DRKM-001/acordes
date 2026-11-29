"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useT } from "@/lib/i18n/client";

/** Toolbar for the paper view. `?auto=1` opens the print/PDF dialog as soon as the page is ready. */
export function PrintTrigger() {
  const t = useT();
  const sp = useSearchParams();
  const auto = sp.get("auto") === "1";
  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => window.print(), 350);
    return () => window.clearTimeout(id);
  }, [auto]);
  return (
    <div className="print-toolbar">
      <span>{t("print.hint")}</span>
      <button type="button" onClick={() => window.print()}>
        {t("print.save")}
      </button>
    </div>
  );
}
