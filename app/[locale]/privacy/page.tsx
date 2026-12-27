import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "@/components/ui/external-link";
import { PageHeader } from "@/components/ui/field";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: t("privacy") };
}

export default function PrivacyPage() {
  const t = useTranslations();
  return (
    <article className="max-w-prose space-y-4 leading-relaxed">
      <PageHeader title={t("legal.privacy")} />
      {(["p1", "p2", "p3", "p4", "p5"] as const).map((key) => (
        <p key={key}>{t(`legal.privacyBody.${key}`)}</p>
      ))}
      <p className="flex flex-wrap gap-x-6 gap-y-2">
        <ExternalLink href="https://policies.google.com/privacy">{t("settings.googlePrivacy")}</ExternalLink>
        <ExternalLink href="https://security.google.com/settings/security/permissions">
          {t("legal.googlePermissions")}
        </ExternalLink>
      </p>
    </article>
  );
}
