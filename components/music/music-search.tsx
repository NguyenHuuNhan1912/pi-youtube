"use client";

import { useTranslations } from "next-intl";
import { SearchBox } from "@/components/search/search-box";

export function MusicSearch() {
  const t = useTranslations("music");
  return (
    <div className="w-full sm:w-88">
      <SearchBox topic="music" placeholder={t("searchPlaceholder")} />
    </div>
  );
}
