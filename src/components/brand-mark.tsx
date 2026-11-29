import { cn } from "@/lib/utils";

/** The bounded "a" icon from the brand kit. Light variant by default, dark variant under the app's `.dark` theme. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-block shrink-0", className)} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/svg/icon-light.svg" alt="" className="absolute inset-0 size-full rounded-[22%] dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/svg/icon-dark.svg" alt="" className="absolute inset-0 hidden size-full rounded-[22%] dark:block" />
    </span>
  );
}
