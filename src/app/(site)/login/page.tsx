import { Container } from "@/components/container";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { signIn, signUp } from "@/app/auth/actions";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const confirm = sp.confirm === "1";
  const next = typeof sp.next === "string" ? sp.next : "/manage";
  const isSignup = sp.mode === "signup";
  const nextQs = `next=${encodeURIComponent(next)}`;
  const { t } = await getT();

  return (
    <Container>
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>{isSignup ? t("login.signupTitle") : t("login.title")}</CardTitle>
          <CardDescription>
            {t("login.desc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirm ? (
            <p className="text-sm">{t("login.confirm")}</p>
          ) : (
            <form action={isSignup ? signUp : signIn} className="space-y-4">
              <input type="hidden" name="next" value={next} />
              <div className="space-y-2">
                <Label htmlFor="email">{t("login.email")}</Label>
                <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t("login.password")}</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full">
                {isSignup ? t("login.create") : t("login.signIn")}
              </Button>
            </form>
          )}

          <p className="mt-4 text-center text-sm text-muted-foreground">
            {isSignup ? (
              <>{t("login.haveAccount")} <Link href={`/login?${nextQs}`} className="underline">{t("login.signIn")}</Link></>
            ) : (
              <>{t("login.newHere")} <Link href={`/login?mode=signup&${nextQs}`} className="underline">{t("login.signupTitle")}</Link></>
            )}
          </p>
        </CardContent>
      </Card>
    </div>
    </Container>
  );
}
