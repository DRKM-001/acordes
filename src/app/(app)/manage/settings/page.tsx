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
import { ProfileCard } from "@/components/profile-card";
import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { MicVocal, ChevronRight, Plus } from "lucide-react";
import { getMyOrgs } from "@/lib/org/server";
import { activateArtistMode } from "@/lib/org/actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: PageProps<"/manage/settings">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  // ?saved=<timestamp>: each save gets a new value, so the card remounts into view mode.
  const saved = typeof sp.saved === "string" ? sp.saved : null;
  const viewer = (await getViewer())!;
  const artists = (await getMyOrgs()).filter((o) => o.kind === "artist");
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

      {saved && !error && (
        <SavedFlash key={saved} message={t("settings.savedShort")} />
      )}
      {/* key: each save remounts the card into view mode; an error keeps the form open */}
      <ProfileCard
        key={error ? `err-${error}` : (saved ?? "view")}
        viewer={viewer}
        editLabel={t("settings.edit")}
        cancelLabel={t("settings.cancel")}
        emptyBio={t("settings.noBio")}
        defaultEditing={!!error}
      >
        <div>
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
        </div>
      </ProfileCard>

      {/* Artist mode: your artist profile(s) */}
      <section className="max-w-xl space-y-3 rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <MicVocal className="size-4 text-muted-foreground" />
          <h2 className="font-semibold">{t("artistMode.title")}</h2>
        </div>
        {artists.length === 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              {t("artistMode.pitch")}
            </p>
            <form action={activateArtistMode}>
              <SubmitButton size="sm" pendingLabel={t("artistMode.creating")}>
                {t("artistMode.activate")}
              </SubmitButton>
            </form>
          </>
        ) : (
          <>
            <ul className="divide-y rounded-lg border">
              {artists.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/org/${a.slug}`}
                    className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40 text-xs font-semibold">
                      {a.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a.avatar_url}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        a.name.slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {a.name}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">
                        acordes.io/org/{a.slug}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/org/new?kind=artist" />}
            >
              <Plus className="size-4" /> {t("artistMode.another")}
            </Button>
          </>
        )}
      </section>
    </Container>
  );
}
