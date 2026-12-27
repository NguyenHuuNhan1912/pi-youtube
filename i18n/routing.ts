import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["vi", "en", "zh-CN", "ja", "ko", "fr", "de", "es", "pt", "hi"],
  defaultLocale: "vi",
  localePrefix: "as-needed",
});

export type AppLocale = (typeof routing.locales)[number];

/** Endonyms: a language is always listed in its own script, so these are not translated. */
export const localeNames: Record<AppLocale, string> = {
  vi: "Tiếng Việt",
  en: "English",
  "zh-CN": "简体中文",
  ja: "日本語",
  ko: "한국어",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
  pt: "Português",
  hi: "हिन्दी",
};

/** Region used for YouTube charts. YouTube has no CN region, so zh-CN uses Singapore. */
export const localeRegions: Record<AppLocale, string> = {
  vi: "VN",
  en: "US",
  "zh-CN": "SG",
  ja: "JP",
  ko: "KR",
  fr: "FR",
  de: "DE",
  es: "ES",
  pt: "BR",
  hi: "IN",
};
