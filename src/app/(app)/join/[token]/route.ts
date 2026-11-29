import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE } from "@/lib/org/server";

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/join/[token]">,
) {
  const { token } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.redirect(
      new URL(`/login?next=/join/${encodeURIComponent(token)}`, req.url),
    );

  const { data: slug, error } = await supabase.rpc("join_org", {
    p_token: token,
  });
  if (error || !slug)
    return NextResponse.redirect(new URL("/setlists?join=invalid", req.url));

  const res = NextResponse.redirect(new URL("/setlists?join=ok", req.url));
  res.cookies.set(ORG_COOKIE, String(slug), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
}
