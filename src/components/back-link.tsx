"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "‹ Listas" at the top of a page. Goes back in history when you came from inside acordes,
 * otherwise (shared link, new tab) to the parent section.
 */
export function BackLink({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        let internal = false;
        try {
          internal =
            !!document.referrer &&
            new URL(document.referrer).origin === window.location.origin;
        } catch {}
        if (internal && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className={cn(
        "-ml-1 inline-flex items-center gap-0.5 rounded-md py-1 pr-2 pl-0.5 font-mono text-xs text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ChevronLeft className="size-4" />
      {label}
    </Link>
  );
}
