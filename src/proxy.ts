import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const CANONICAL_HOST = "acordes.io";
const LEGACY_HOSTS = new Set(["www.acordes.io", "acordes.rovelo-ga.workers.dev"]);

export async function proxy(request: NextRequest) {
  // www + the old workers.dev URL redirect to the canonical domain.
  const host = request.headers.get("host") ?? "";
  if (LEGACY_HOSTS.has(host)) {
    const url = new URL(request.url);
    url.host = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }
  return await updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
