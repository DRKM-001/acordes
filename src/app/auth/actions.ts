"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

function creds(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    next: String(formData.get("next") ?? "/manage") || "/manage",
  };
}

export async function signIn(formData: FormData) {
  const { email, password, next } = creds(formData);
  const back = `/login?next=${encodeURIComponent(next)}`;
  if (!email || !password) redirect(`${back}&error=Email+and+password+required`);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`${back}&error=${encodeURIComponent(error.message)}`);
  redirect(next);
}

export async function signUp(formData: FormData) {
  const { email, password, next } = creds(formData);
  const back = `/login?mode=signup&next=${encodeURIComponent(next)}`;
  if (!email || !password) redirect(`${back}&error=Email+and+password+required`);
  if (password.length < 6) redirect(`${back}&error=Password+must+be+at+least+6+characters`);

  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) redirect(`${back}&error=${encodeURIComponent(error.message)}`);

  // If email confirmation is off, a session exists and the user is signed in.
  if (data.session) redirect(next);
  redirect(`/login?next=${encodeURIComponent(next)}&confirm=1`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
