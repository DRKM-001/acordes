/** Time-zone helpers usable on server and client. Event times are stored as UTC instants. */
export const DEFAULT_TZ = "America/Los_Angeles";

export function validTz(tz: string | null | undefined): string {
  if (!tz) return DEFAULT_TZ;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

/** Wall-clock date ("YYYY-MM-DD") and time ("HH:MM") of an instant in a zone. */
export function partsInTz(iso: string, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    day: Number(p.day),
  };
}

/** Offset (ms) of `tz` from UTC at instant `ms`. */
function offsetAt(ms: number, tz: string) {
  const { date, time } = partsInTz(new Date(ms).toISOString(), tz);
  const asUtc = Date.parse(`${date}T${time}:00Z`);
  return asUtc - Math.floor(ms / 60000) * 60000;
}

/** Wall-clock date + time in `tz` → UTC ISO string (handles DST). */
export function zonedToUtc(date: string, time: string, tz: string) {
  const wall = Date.parse(`${date}T${time || "00:00"}:00Z`);
  let utc = wall - offsetAt(wall, tz);
  utc = wall - offsetAt(utc, tz); // second pass settles DST edges
  return new Date(utc).toISOString();
}
