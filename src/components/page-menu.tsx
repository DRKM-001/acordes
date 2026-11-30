"use client";

import { useCallback, useState, useTransition, type ReactNode } from "react";
import {
  MoreHorizontal,
  Pencil,
  FileDown,
  FolderInput,
  Trash2,
  Plus,
} from "lucide-react";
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
import { SheetPanel } from "@/components/add-member-sheet";
import { showToast } from "@/components/toast";
import { useT } from "@/lib/i18n/client";

/**
 * ⋯ for a set list or event page: edit details (in a sheet), PDF, move, delete.
 * `edit.form` is a server-rendered form; the sheet closes once it's submitted.
 */
export function PageMenu({
  edit,
  pdfHref,
  move,
  remove,
}: {
  edit?: { label: string; form: ReactNode };
  pdfHref?: string | null;
  move?: {
    targets: { id: string; name: string }[];
    action: (orgId: string) => Promise<void>;
  };
  remove?: { label: string; confirm: string; action: () => Promise<void> };
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [, start] = useTransition();
  const close = useCallback(() => setEditing(false), []);
  const canMove = !!move && move.targets.length > 0;
  if (!edit && !pdfHref && !canMove && !remove) return null;
  return (
    <>
      {edit && (
        <SheetPanel open={editing} onClose={close} title={edit.label}>
          <div onSubmitCapture={() => setTimeout(close, 250)}>{edit.form}</div>
        </SheetPanel>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label={t("page.more")}
            />
          }
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            {edit && (
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <Pencil className="size-4" /> {edit.label}
              </DropdownMenuItem>
            )}
            {pdfHref && (
              <DropdownMenuItem
                render={<a href={pdfHref} target="_blank" rel="noopener" />}
              >
                <FileDown className="size-4" /> {t("print.download")}
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          {canMove && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {t("setlist.moveTo")}
                </DropdownMenuLabel>
                {move!.targets.map((o) => (
                  <DropdownMenuItem
                    key={o.id}
                    onClick={() =>
                      start(async () => {
                        await move!.action(o.id);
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
          {remove && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    if (window.confirm(remove.confirm))
                      start(() => remove.action());
                  }}
                >
                  <Trash2 className="size-4" /> {remove.label}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

/** "+ Agregar" that opens a sheet with the pickers (they stay open for several adds). */
export function AddSheet({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="xs" variant="ghost" onClick={() => setOpen(true)}>
        <Plus className="size-3.5" /> {label}
      </Button>
      <SheetPanel open={open} onClose={close} title={label}>
        {children}
      </SheetPanel>
    </>
  );
}
