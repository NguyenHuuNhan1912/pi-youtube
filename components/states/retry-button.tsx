"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";

/** Runs `onRetry`, or re-renders the page on the server when there is none. */
export function RetryButton({ onRetry }: { onRetry?: () => void }) {
  const t = useTranslations("state");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      disabled={pending}
      onClick={onRetry ?? (() => startTransition(() => router.refresh()))}
    >
      {t("retry")}
    </Button>
  );
}
