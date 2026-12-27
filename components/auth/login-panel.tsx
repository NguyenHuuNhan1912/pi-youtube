"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { SignInIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/use-session";
import { AuthError } from "./auth-error";

export function LoginPanel() {
  const t = useTranslations("auth");
  const params = useSearchParams();
  const { ready, configured } = useSession();
  const returnTo = params.get("returnTo") ?? "/";

  return (
    <div className="w-full">
      <AuthError code={params.get("error")} />
      <div className="flex flex-col gap-3">
        {ready && !configured ? (
          <p role="status" className="rounded-xl bg-hover px-4 py-3 text-left text-sm">
            {t("notConfigured")}
          </p>
        ) : (
          <Button asChild size="lg" className="h-12 rounded-full text-base">
            <a href={`/api/auth/google?${new URLSearchParams({ returnTo })}`}>
              <SignInIcon />
              {t("google")}
            </a>
          </Button>
        )}
        <Button asChild size="lg" variant="secondary" className="h-12 rounded-full text-base">
          <Link href="/">{t("guest")}</Link>
        </Button>
      </div>
    </div>
  );
}
