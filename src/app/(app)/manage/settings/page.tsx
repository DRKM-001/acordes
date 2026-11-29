import { getViewer } from "@/lib/profile";
import { updateProfile, removeAvatar } from "./actions";
import { UserAvatar } from "@/components/user-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/manage/settings">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const saved = sp.saved === "1";
  const viewer = (await getViewer())!;

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Your profile as others see it on songs and set lists.</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Display name and avatar.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateProfile} className="space-y-5">
            <div className="flex items-center gap-4">
              <UserAvatar viewer={viewer} className="size-16 text-base" />
              <div className="space-y-1.5">
                <Label htmlFor="avatar">Avatar</Label>
                <Input id="avatar" name="avatar" type="file" accept="image/*" className="max-w-xs" />
                <p className="text-xs text-muted-foreground">PNG, JPG or WebP, up to 2 MB.</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="display_name">Display name</Label>
              <Input id="display_name" name="display_name" defaultValue={viewer.name} maxLength={60} />
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={viewer.email ?? ""} disabled />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {saved && !error && <p className="text-sm text-muted-foreground">Saved.</p>}

            <div className="flex items-center gap-2">
              <Button type="submit">Save changes</Button>
              {viewer.avatarUrl && (
                <Button type="submit" variant="ghost" formAction={removeAvatar}>
                  Remove avatar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
