"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n/client";

/** Shared name/date/time/place/notes fields. `tz` carries the browser's UTC offset so the server stores the right instant. */
export function EventFields({
  defaults,
}: {
  defaults?: {
    name?: string;
    date?: string;
    time?: string;
    place?: string | null;
    notes?: string | null;
  };
}) {
  const t = useT();
  const tz = typeof window !== "undefined" ? new Date().getTimezoneOffset() : 0;
  return (
    <>
      <input type="hidden" name="tz" value={tz} />
      <div className="space-y-2">
        <Label htmlFor="name">{t("eventNew.name")}</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={120}
          defaultValue={defaults?.name}
          placeholder={t("eventNew.namePlaceholder")}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="date">{t("eventNew.date")}</Label>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={defaults?.date}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time">{t("eventNew.time")}</Label>
          <Input
            id="time"
            name="time"
            type="time"
            defaultValue={defaults?.time}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="place">{t("eventNew.place")}</Label>
        <Input
          id="place"
          name="place"
          maxLength={200}
          defaultValue={defaults?.place ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">{t("eventNew.notes")}</Label>
        <Textarea
          id="notes"
          name="notes"
          rows={3}
          defaultValue={defaults?.notes ?? ""}
        />
      </div>
    </>
  );
}
