import { Container } from "@/components/container";
import { getViewer } from "@/lib/profile";
import { updateProfile, removeAvatar } from "./actions";
import { UserAvatar } from "@/components/user-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/manage/settings">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const saved = sp.saved === "1";
  const viewer = (await getViewer())!;
  const { t } = await getT();

  return (
    <Container className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("settings.subtitle")}</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t("settings.profile")}</CardTitle>
          <CardDescription>{t("settings.profileDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateProfile} className="space-y-5">
            <div className="flex items-center gap-4">
              <UserAvatar viewer={viewer} className="size-16 text-base" />
              <div className="space-y-1.5">
                <Label htmlFor="avatar">{t("settings.avatar")}</Label>
                <Input id="avatar" name="avatar" type="file" accept="image/*" className="max-w-xs" />
                <p className="text-xs text-muted-foreground">{t("settings.avatarHint")}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="display_name">{t("settings.displayName")}</Label>
              <Input id="display_name" name="display_name" defaultValue={viewer.name} maxLength={60} />
            </div>

            <div className="space-y-2">
              <Label>{t("settings.email")}</Label>
              <Input value={viewer.email ?? ""} disabled />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {saved && !error && <p className="text-sm text-muted-foreground">{t("settings.saved")}</p>}

            <div className="flex items-center gap-2">
              <Button type="submit">{t("settings.save")}</Button>
              {viewer.avatarUrl && (
                <Button type="submit" variant="ghost" formAction={removeAvatar}>
                  {t("settings.removeAvatar")}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
}
