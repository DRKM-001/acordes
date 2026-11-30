import { Container } from "@/components/container";
import { BackLink } from "@/components/back-link";
import { SubmitButton } from "@/components/submit-button";
import { SavedFlash } from "@/components/saved-flash";
import { getViewer } from "@/lib/profile";
import { updateProfile, removeAvatar } from "./actions";
import { AvatarPicker } from "@/components/avatar-picker";
import { BioField } from "@/components/bio-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: PageProps<"/manage/settings">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const saved = sp.saved === "1";
  const viewer = (await getViewer())!;
  const { t } = await getT();

  return (
    <Container className="space-y-6">
      <BackLink href="/" label={t("nav.songs")} className="-mb-4" />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("settings.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("settings.subtitle")}
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t("settings.profile")}</CardTitle>
          <CardDescription>{t("settings.profileDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateProfile} className="space-y-5">
            <AvatarPicker viewer={viewer} />

            <div className="space-y-2">
              <Label htmlFor="display_name">{t("settings.displayName")}</Label>
              <Input
                id="display_name"
                name="display_name"
                defaultValue={viewer.name}
                maxLength={60}
              />
            </div>

            <BioField
              defaultValue={viewer.bio ?? ""}
              label={t("settings.bio")}
              placeholder={t("settings.bioPlaceholder")}
            />

            <div className="space-y-2">
              <Label>{t("settings.email")}</Label>
              <Input value={viewer.email ?? ""} disabled />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {saved && !error && (
              <SavedFlash message={t("settings.savedShort")} />
            )}

            <SubmitButton pendingLabel={t("common.saving")}>
              {t("settings.save")}
            </SubmitButton>
          </form>
          {viewer.avatarUrl && (
            <form action={removeAvatar} className="mt-3">
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
              >
                {t("settings.removeAvatar")}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
