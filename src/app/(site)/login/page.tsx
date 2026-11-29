import { Container } from "@/components/container";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { signIn, signUp } from "@/app/auth/actions";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const confirm = sp.confirm === "1";
  const next = typeof sp.next === "string" ? sp.next : "/manage";
  const isSignup = sp.mode === "signup";
  const nextQs = `next=${encodeURIComponent(next)}`;

  return (
    <Container>
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>{isSignup ? "Create an account" : "Sign in"}</CardTitle>
          <CardDescription>
            Anyone can read songs. Sign in to add or edit them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirm ? (
            <p className="text-sm">Check your email to confirm your account, then sign in.</p>
          ) : (
            <form action={isSignup ? signUp : signIn} className="space-y-4">
              <input type="hidden" name="next" value={next} />
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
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
                {isSignup ? "Create account" : "Sign in"}
              </Button>
            </form>
          )}

          <p className="mt-4 text-center text-sm text-muted-foreground">
            {isSignup ? (
              <>Already have an account? <Link href={`/login?${nextQs}`} className="underline">Sign in</Link></>
            ) : (
              <>New here? <Link href={`/login?mode=signup&${nextQs}`} className="underline">Create an account</Link></>
            )}
          </p>
        </CardContent>
      </Card>
    </div>
    </Container>
  );
}
