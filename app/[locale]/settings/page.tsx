import { useTranslations } from "next-intl";
import { type ReactNode, Suspense } from "react";
import { AccountSettings } from "@/components/auth/account-settings";
import { AppearanceSetting } from "@/components/settings/appearance-setting";
import { LanguageSetting } from "@/components/settings/language-setting";
import { PlaybackSetting } from "@/components/settings/playback-setting";
import { PrivacySetting } from "@/components/settings/privacy-setting";
import { ExternalLink } from "@/components/ui/external-link";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import packageJson from "@/package.json";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title"), robots: { index: false } };
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border-t py-8 first-of-type:border-t-0">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const t = useTranslations();
  const internalLink = "text-primary-text underline underline-offset-4 hover:no-underline";

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
      <Section title={t("account.title")}>
        <Suspense fallback={<div className="h-32" />}>
          <AccountSettings />
        </Suspense>
      </Section>
      <Section title={t("settings.appearance")} hint={t("settings.themeHint")}>
        <AppearanceSetting />
      </Section>
      <Section title={t("settings.language")}>
        <LanguageSetting />
      </Section>
      <Section title={t("settings.playback")}>
        <PlaybackSetting />
      </Section>
      <Section title={t("settings.privacy")} hint={t("settings.privacyHint")}>
        <PrivacySetting />
      </Section>
      <Section title={t("settings.about")}>
        <p>{t("settings.version", { version: packageJson.version })}</p>
        <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
          {t("settings.aboutBody")}
        </p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/terms" className={internalLink}>{t("legal.terms")}</Link>
          <Link href="/privacy" className={internalLink}>{t("legal.privacy")}</Link>
          <ExternalLink href="https://www.youtube.com/t/terms">{t("settings.youtubeTerms")}</ExternalLink>
          <ExternalLink href="https://policies.google.com/privacy">{t("settings.googlePrivacy")}</ExternalLink>
        </p>
      </Section>
    </div>
  );
}
