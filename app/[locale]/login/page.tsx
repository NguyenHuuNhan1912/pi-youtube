import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { LoginPanel } from "@/components/auth/login-panel";
import { LogoMark } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("signIn");

export default function LoginPage() {
  const t = useTranslations();
  const link = "underline underline-offset-4 hover:text-primary-text";
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-12 text-center md:py-20">
      <LogoMark className="size-16" />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-balance">{t("auth.welcome")}</h1>
      <p className="mt-1 mb-8 text-muted-foreground">{t("meta.slogan")}</p>
      <Suspense fallback={<div className="h-28" />}>
        <LoginPanel />
      </Suspense>
      <p className="mt-5 text-sm text-pretty text-muted-foreground">{t("auth.guestNote")}</p>
      <p className="mt-4 text-sm text-pretty text-muted-foreground">
        {t.rich("auth.agree", {
          terms: (chunks) => <Link href="/terms" className={link}>{chunks}</Link>,
          privacy: (chunks) => <Link href="/privacy" className={link}>{chunks}</Link>,
        })}
      </p>
    </div>
  );
}
