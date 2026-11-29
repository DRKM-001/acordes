"use client";

import { FileDown, FileText, Music, FileCode2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n/client";

/** Download menu on a song: PDF (print view), MIDI chord track, ChordPro, plain text — all in the shown key. */
export function ExportMenu({
  basePath,
  keyName,
}: {
  basePath: string;
  keyName: string | null;
}) {
  const t = useT();
  const q = keyName ? `?key=${encodeURIComponent(keyName)}` : "";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            aria-label={t("export.title")}
            title={t("export.title")}
          />
        }
      >
        <FileDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
            {t("export.title")}
            {keyName ? ` · ${keyName}` : ""}
          </DropdownMenuLabel>
          <DropdownMenuItem
            render={
              <a
                href={`${basePath}/print${q}`}
                target="_blank"
                rel="noopener"
              />
            }
          >
            <Printer className="size-4" /> PDF{" "}
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              {t("export.pdfHint")}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={`${basePath}/export/mid${q}`} />}>
            <Music className="size-4" /> MIDI{" "}
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              .mid · {t("export.midiHint")}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={`${basePath}/export/cho${q}`} />}>
            <FileCode2 className="size-4" /> ChordPro{" "}
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              .cho
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={`${basePath}/export/txt${q}`} />}>
            <FileText className="size-4" /> {t("export.text")}{" "}
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              .txt
            </span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
