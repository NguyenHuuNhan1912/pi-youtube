"use client";

import { useTranslations } from "next-intl";
import { ACCENTS, DENSITIES, useSettingsStore } from "@/stores/settings.store";
import { THEMES, useThemeStore } from "@/stores/theme.store";
import { ChoiceGroup } from "./choice-group";

export function AppearanceSetting() {
  const t = useTranslations("settings");
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const { accent, density, update } = useSettingsStore();

  return (
    <div className="space-y-6">
      <ChoiceGroup
        label={t("theme")}
        value={theme}
        onChange={setTheme}
        options={THEMES.map((value) => ({ value, label: t(`themes.${value}`) }))}
        className="grid-cols-3"
      />
      <ChoiceGroup
        label={t("accent")}
        showLabel
        value={accent}
        onChange={(value) => update({ accent: value })}
        options={ACCENTS.map((value) => ({ value, label: t(`accents.${value}`) }))}
        className="grid-cols-3"
      />
      <ChoiceGroup
        label={t("density")}
        showLabel
        value={density}
        onChange={(value) => update({ density: value })}
        options={DENSITIES.map((value) => ({ value, label: t(`densities.${value}`) }))}
        className="grid-cols-2"
      />
    </div>
  );
}
