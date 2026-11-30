"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toSquareJpeg } from "@/components/avatar-picker";
import { useT } from "@/lib/i18n/client";

/** Org tile: shows the org image (or initials); admins tap it to upload / remove. */
export function OrgAvatarPicker({
  name,
  initials,
  url,
  editable,
  upload,
  remove,
}: {
  name: string;
  initials: string;
  url: string | null;
  editable: boolean;
  upload: (fd: FormData) => Promise<void>;
  remove: () => Promise<void>;
}) {
  const t = useT();
  const pick = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const src = preview ?? url;

  const tile = (
    <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/40 text-xl font-semibold">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? (
        <img src={src} alt={name} className="size-full object-cover" />
      ) : (
        initials
      )}
      {pending && (
        <span className="absolute inset-0 flex items-center justify-center bg-background/60">
          <Loader2 className="size-5 animate-spin" />
        </span>
      )}
    </span>
  );
  if (!editable) return tile;

  return (
    <div className="group relative shrink-0">
      <button
        type="button"
        onClick={() => pick.current?.click()}
        aria-label={t("orgPage.changeImage")}
        title={t("orgPage.changeImage")}
        className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {tile}
        {/* Camera hint only while there's no image, so it never covers a logo. */}
        {!src && (
          <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm group-hover:text-foreground">
            <Camera className="size-3" />
          </span>
        )}
      </button>
      {src && (
        <button
          type="button"
          onClick={() => {
            if (!window.confirm(t("orgPage.removeImage") + "?")) return;
            setPreview(null);
            start(() => remove());
          }}
          aria-label={t("orgPage.removeImage")}
          title={t("orgPage.removeImage")}
          className="absolute -top-1.5 -right-1.5 hidden size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm group-hover:flex hover:text-destructive"
        >
          <Trash2 className="size-3" />
        </button>
      )}
      <input
        ref={pick}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const small = await toSquareJpeg(f);
          setPreview(URL.createObjectURL(small));
          const fd = new FormData();
          fd.append("image", small);
          start(() => upload(fd));
        }}
      />
    </div>
  );
}
