"use client";

import Link from "next/link";
import { useTransition } from "react";
import { MoreHorizontal, Play, FolderInput, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { showToast } from "@/components/toast";
import { useT } from "@/lib/i18n/client";

/** ⋯ on a set list card: play, move to another group/artist, delete. */
export function SetlistCardMenu({
  id,
  name,
  canPlay,
  moveTargets,
  canDelete,
  move,
  remove,
}: {
  id: string;
  name: string;
  canPlay: boolean;
  moveTargets: { id: string; name: string }[];
  canDelete: boolean;
  move: (orgId: string) => Promise<void>;
  remove: () => Promise<void>;
}) {
  const t = useT();
  const [, start] = useTransition();
  if (!canPlay && !moveTargets.length && !canDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="bg-card/80 text-muted-foreground"
            aria-label={t("setlist.more")}
          />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {canPlay && (
          <DropdownMenuGroup>
            <DropdownMenuItem render={<Link href={`/setlists/${id}/play`} />}>
              <Play className="size-4" /> {t("setlist.play")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        )}
        {moveTargets.length > 0 && (
          <>
            {canPlay && <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                {t("setlist.moveTo")}
              </DropdownMenuLabel>
              {moveTargets.map((o) => (
                <DropdownMenuItem
                  key={o.id}
                  onClick={() =>
                    start(async () => {
                      await move(o.id);
                      showToast({
                        message: `${t("setlist.moved")} · ${o.name}`,
                      });
                    })
                  }
                >
                  <FolderInput className="size-4" /> {o.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => {
                  if (
                    window.confirm(t("action.deleteConfirm", { title: name }))
                  )
                    start(() => remove());
                }}
              >
                <Trash2 className="size-4" /> {t("setlist.delete")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
