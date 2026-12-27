import type { MetadataRoute } from "next";
import { type AppLocale, routing } from "@/i18n/routing";
import { TOPICS } from "@/lib/api-types";
import { appUrl } from "@/lib/app-url";
import { topicHref } from "@/lib/navigation";

const PATHS = ["", "/explore", "/shorts", "/music", ...TOPICS.map(topicHref), "/terms", "/privacy"];

const localized = (path: string, locale: AppLocale) =>
  `${appUrl()}${locale === routing.defaultLocale ? "" : `/${locale}`}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({
    url: localized(path, routing.defaultLocale),
    alternates: {
      languages: Object.fromEntries(routing.locales.map((locale) => [locale, localized(path, locale)])),
    },
  }));
}
