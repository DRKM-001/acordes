"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/org/slug";

export function OrgNameFields({
  labels,
}: {
  labels: { name: string; slug: string; hint: string };
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const effective = touched ? slug : slugify(name);
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="name">{labels.name}</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slug">{labels.slug}</Label>
        <div className="flex items-center gap-1 font-mono text-sm">
          <span className="text-muted-foreground">acordes.io/orgs/</span>
          <Input
            id="slug"
            name="slug"
            className="font-mono"
            value={effective}
            onChange={(e) => {
              setTouched(true);
              setSlug(slugify(e.target.value));
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">{labels.hint}</p>
      </div>
    </>
  );
}
