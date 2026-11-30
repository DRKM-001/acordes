import { cookies } from "next/headers";
import { validTz } from "@/lib/tz";

/** The viewer's IANA time zone (set by <TzCookie/>), else the default. */
export async function getTz() {
  return validTz((await cookies()).get("tz")?.value);
}
