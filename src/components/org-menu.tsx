"use client";

import { useState } from "react";
import { MoreHorizontal, LogOut, Trash2, Pencil } from "lucide-react";
import { OrgEditSheet } from "@/components/org-edit-sheet";
import type { OrgEditState } from "@/lib/org/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n/client";

export function OrgMenu({
  canLeave,
  canDelete,
  leave,
  remove,
  edit,
}: {
  canLeave: boolean;
  canDelete: boolean;
  leave: () => Promise<void>;
  remove: () => Promise<void>;
  /** Admins: the org's current values and the save action. */
  edit?: {
    org: { name: string; slug: string; description: string | null };
    action: (prev: OrgEditState, fd: FormData) => Promise<OrgEditState>;
  };
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  if (!canLeave && !canDelete && !edit) return null;
  return (
    <>
      {edit && (
        <OrgEditSheet
          open={editing}
          onClose={() => setEditing(false)}
          org={edit.org}
          action={edit.action}
        />
      )}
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
          {edit && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setEditing(true)}>
                  <Pencil className="size-4" /> {t("orgPage.edit")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              {(canLeave || canDelete) && <DropdownMenuSeparator />}
            </>
          )}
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
    </>
  );
}
