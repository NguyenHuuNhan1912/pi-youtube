"use client";

import { useTranslations } from "next-intl";
import { WarningIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useTranslations("state");

  return (
    <StateView
      icon={WarningIcon}
      title={t("errors.unexpected.title")}
      actions={<Button onClick={() => retry()}>{t("retry")}</Button>}
    >
      {t("errors.unexpected.body")}
    </StateView>
  );
}
