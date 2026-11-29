"use client";

import { useState } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { ChordDiagram } from "@/components/chord-diagram";
import { voicingFor } from "@/lib/chord-shapes";
import { cn } from "@/lib/utils";

/** A chord label that shows its guitar voicing on hover / tap. */
export function ChordHover({ chord, className }: { chord: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const voicing = voicingFor(chord);
  if (!voicing) return <span className={className}>{chord}</span>;

  return (
    <HoverCard open={open} onOpenChange={setOpen}>
      <HoverCardTrigger
        render={<span />}
        delay={150}
        closeDelay={80}
        onClick={() => setOpen((o) => !o)}
        className={cn("cursor-default rounded-sm px-0.5 -mx-0.5 transition-colors hover:bg-chord-bg data-popup-open:bg-chord-bg", className)}
      >
        {chord}
      </HoverCardTrigger>
      <HoverCardContent side="top" sideOffset={6} className="w-auto p-2">
        <div className="flex flex-col items-center gap-1">
          <ChordDiagram voicing={voicing} name={chord} />
          <span className="font-mono text-xs font-bold text-chord">{chord}</span>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
