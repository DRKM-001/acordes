"use client";

import { useState, type ReactNode } from "react";
import { Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-menu";
import type { Viewer } from "@/lib/viewer";

/** Your profile as others see it; the pencil switches to the edit form (passed as children). */
export function ProfileCard({
  viewer,
  editLabel,
  cancelLabel,
  emptyBio,
  defaultEditing = false,
  children,
}: {
  viewer: Viewer;
  editLabel: string;
  cancelLabel: string;
  emptyBio: string;
  defaultEditing?: boolean;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(defaultEditing);
  return (
    <div className="relative max-w-xl rounded-xl border bg-card p-5 sm:p-6">
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-3 right-3 text-muted-foreground"
        onClick={() => setEditing((e) => !e)}
        aria-label={editing ? cancelLabel : editLabel}
        title={editing ? cancelLabel : editLabel}
      >
        {editing ? <X className="size-4" /> : <Pencil className="size-4" />}
      </Button>
      {editing ? (
        children
      ) : (
        <div className="flex items-center gap-4 pr-8">
          <UserAvatar viewer={viewer} className="size-20 text-xl" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="truncate text-xl font-semibold tracking-tight">
              {viewer.name}
            </div>
            <p
              className={
                viewer.bio
                  ? "text-sm text-foreground/80"
                  : "text-sm text-muted-foreground italic"
              }
            >
              {viewer.bio || emptyBio}
            </p>
            {viewer.email && (
              <div className="truncate font-mono text-xs text-muted-foreground">
                {viewer.email}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
