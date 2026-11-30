"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Submit button that shows a spinner + "Saving…" while its form's server action runs. */
export function SubmitButton({
  children,
  pendingLabel,
  size,
  className,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  size?: "sm" | "default";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size={size} disabled={pending} className={className}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" /> {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
