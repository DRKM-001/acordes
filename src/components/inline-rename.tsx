"use client";

import { useState, useTransition } from "react";
import { Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/** Heading with a pencil; click to edit in place. `save` is a server action taking the new name. */
export function InlineRename({
  name,
  save,
  className,
}: {
  name: string;
  save: (name: string) => Promise<void>;
  className?: string;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();

  if (!editing) {
    return (
      <h1 className={className}>
        <span className="truncate">{name}</span>
        <button
          type="button"
          onClick={() => {
            setValue(name);
            setEditing(true);
          }}
          className="ml-2 inline-flex align-middle text-muted-foreground hover:text-foreground"
          aria-label={t("orgPage.rename")}
        >
          <Pencil className="size-4" />
        </button>
      </h1>
    );
  }
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const next = value.trim();
        if (!next || next === name) return setEditing(false);
        start(async () => {
          await save(next);
          setEditing(false);
        });
      }}
    >
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={60}
        autoFocus
        className="h-9 text-xl font-semibold"
      />
      <Button
        type="submit"
        size="icon-sm"
        variant="outline"
        disabled={pending}
        aria-label={t("orgPage.save")}
      >
        <Check className="size-4" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        onClick={() => setEditing(false)}
        aria-label="Cancel"
      >
        <X className="size-4" />
      </Button>
    </form>
  );
}
