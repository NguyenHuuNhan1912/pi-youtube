import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "@/components/ui/external-link";
import { PageHeader } from "@/components/ui/field";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");
  return { title: t("terms") };
}

export default function TermsPage() {
  const t = useTranslations();
  return (
    <article className="max-w-prose space-y-4 leading-relaxed">
      <PageHeader title={t("legal.terms")} />
      {(["p1", "p2", "p3", "p4"] as const).map((key) => (
        <p key={key}>{t(`legal.termsBody.${key}`)}</p>
      ))}
      <p>
        <ExternalLink href="https://www.youtube.com/t/terms">{t("settings.youtubeTerms")}</ExternalLink>
      </p>
    </article>
  );
}
