"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localeNames, routing } from "@/i18n/routing";
import { ChoiceGroup } from "./choice-group";

export function LanguageSetting() {
  const t = useTranslations("settings");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <ChoiceGroup
      label={t("language")}
      value={locale}
      onChange={(next) => router.replace(pathname, { locale: next, scroll: false })}
      options={routing.locales.map((value) => ({
        value,
        label: localeNames[value],
        lang: value,
      }))}
      className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
    />
  );
}
