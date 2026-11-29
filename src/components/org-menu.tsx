"use client";

import { MoreHorizontal, LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n/client";

export function OrgMenu({
  canLeave,
  canDelete,
  leave,
  remove,
}: {
  canLeave: boolean;
  canDelete: boolean;
  leave: () => Promise<void>;
  remove: () => Promise<void>;
}) {
  const t = useT();
  if (!canLeave && !canDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label="More"
          />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          {canLeave && (
            <DropdownMenuItem
              onClick={() => {
                if (window.confirm(t("orgPage.leaveConfirm"))) void leave();
              }}
            >
              <LogOut className="size-4" /> {t("orgPage.leave")}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                if (window.confirm(t("orgPage.deleteConfirm"))) void remove();
              }}
            >
              <Trash2 className="size-4" /> {t("orgPage.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
