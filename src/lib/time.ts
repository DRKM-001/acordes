/** Request-time helpers (kept out of components so render stays pure for the linter). */
export function isoHoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3600e3).toISOString();
}

export function timeAgo(iso: string, locale: string) {
  const rtf = new Intl.RelativeTimeFormat(locale === "es" ? "es" : "en", {
    numeric: "auto",
  });
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return rtf.format(-Math.max(1, mins), "minute");
  if (mins < 60 * 24) return rtf.format(-Math.round(mins / 60), "hour");
  return rtf.format(-Math.round(mins / 1440), "day");
}
