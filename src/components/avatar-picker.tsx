"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials, type Viewer } from "@/lib/viewer";
import { useT } from "@/lib/i18n/client";

const SIZE = 384; // square, center-cropped; lands well under 100 KB as JPEG

export async function toSquareJpeg(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2;
  const sy = (bmp.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  canvas.getContext("2d")!.drawImage(bmp, sx, sy, side, side, 0, 0, SIZE, SIZE);
  const blob: Blob = await new Promise((res) =>
    canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.86),
  );
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

/** Tap the avatar to pick a photo; it's cropped square and shrunk on-device before submit. */
export function AvatarPicker({ viewer }: { viewer: Viewer }) {
  const t = useT();
  const pick = useRef<HTMLInputElement>(null);
  const submit = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !submit.current) return;
    setBusy(true);
    try {
      const small = await toSquareJpeg(f);
      const dt = new DataTransfer();
      dt.items.add(small);
      submit.current.files = dt.files;
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(small);
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => pick.current?.click()}
        className="group relative shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={t("settings.changeAvatar")}
      >
        <Avatar className="size-20 text-lg">
          {(preview || viewer.avatarUrl) && (
            <AvatarImage src={preview ?? viewer.avatarUrl!} alt={viewer.name} />
          )}
          <AvatarFallback>{initials(viewer.name)}</AvatarFallback>
        </Avatar>
        <span className="absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm group-hover:text-foreground">
          <Camera className="size-3.5" />
        </span>
      </button>
      <div className="space-y-1 text-sm">
        <button
          type="button"
          onClick={() => pick.current?.click()}
          className="font-medium underline-offset-4 hover:underline"
        >
          {busy ? t("settings.preparing") : t("settings.changeAvatar")}
        </button>
        <p className="text-xs text-muted-foreground">
          {t("settings.avatarHint")}
        </p>
      </div>
      {/* What the user picks (any size) */}
      <input
        ref={pick}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />
      {/* What actually gets submitted (small square JPEG) */}
      <input
        ref={submit}
        type="file"
        name="avatar"
        className="hidden"
        tabIndex={-1}
        aria-hidden
      />
    </div>
  );
}
