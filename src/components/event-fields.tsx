"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n/client";

/** Shared name/date/time/place/notes fields. `tzname` carries the browser's time zone so the server stores the right instant. */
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
  const [date, setDate] = useState(defaults?.date ?? "");
  const [time, setTime] = useState(defaults?.time ?? "");
  const [picked, setPicked] = useState<string | null>(null);
  const quick = [
    { kind: "today" as const, label: t("eventNew.today") },
    { kind: "tomorrow" as const, label: t("eventNew.tomorrow") },
    { kind: "sunday" as const, label: t("eventNew.sunday") },
  ];
  // Set after mount: a server-rendered value would be the server's zone.
  const tzRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      if (tzRef.current)
        tzRef.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {}
  }, []);
  return (
    <>
      <input ref={tzRef} type="hidden" name="tzname" defaultValue="" />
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
      <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-3">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="date">{t("eventNew.date")}</Label>
          <PickerInput
            id="date"
            name="date"
            type="date"
            value={date}
            onChange={(v) => {
              setDate(v);
              setPicked(null);
            }}
            icon={<CalendarDays className="size-4" />}
            placeholder={t("eventNew.pickDate")}
          />
          <div className="flex flex-wrap gap-1.5">
            {quick.map((q) => (
              <button
                key={q.kind}
                type="button"
                onClick={() => {
                  setDate(quickDate(q.kind));
                  setPicked(q.kind);
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                  picked === q.kind
                    ? "border-foreground/40 bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="time">{t("eventNew.time")}</Label>
          <PickerInput
            id="time"
            name="time"
            type="time"
            value={time}
            onChange={setTime}
            icon={<Clock3 className="size-4" />}
            placeholder={t("eventNew.optional")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="place">{t("eventNew.place")}</Label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="place"
            name="place"
            maxLength={200}
            defaultValue={defaults?.place ?? ""}
            placeholder={t("eventNew.placePlaceholder")}
            className="pl-9"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">{t("eventNew.notes")}</Label>
        <Textarea
          id="notes"
          name="notes"
          rows={3}
          defaultValue={defaults?.notes ?? ""}
          placeholder={t("eventNew.notesPlaceholder")}
        />
      </div>
    </>
  );
}

/** yyyy-mm-dd in the browser's local calendar. */
function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Date for a quick chip, computed in the browser's own calendar when tapped. */
function quickDate(kind: "today" | "tomorrow" | "sunday") {
  const now = new Date();
  const n =
    kind === "today"
      ? 0
      : kind === "tomorrow"
        ? 1
        : (7 - now.getDay()) % 7 || 7;
  return ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
}

/** Native date/time input that fits narrow screens, with an icon and a visible empty state. */
function PickerInput({
  id,
  name,
  type,
  value,
  onChange,
  icon,
  placeholder,
}: {
  id: string;
  name: string;
  type: "date" | "time";
  value: string;
  onChange: (v: string) => void;
  icon: React.ReactNode;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
        {icon}
      </span>
      <Input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full min-w-0 appearance-none pl-9 text-left [&::-webkit-date-and-time-value]:min-h-[1.25em] [&::-webkit-date-and-time-value]:text-left",
          !value && "text-transparent focus:text-foreground",
        )}
      />
      {!value && (
        <span className="pointer-events-none absolute top-1/2 left-9 -translate-y-1/2 truncate text-sm text-muted-foreground">
          {placeholder}
        </span>
      )}
    </div>
  );
}
