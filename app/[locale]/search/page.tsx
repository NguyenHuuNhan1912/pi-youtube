import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { SearchResults } from "@/components/search/search-results";
import { RowsSkeleton } from "@/components/video/video-grid";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("search");
  return { title: t("label"), robots: { index: false } };
}

export default function SearchPage() {
  return (
    <Suspense fallback={<RowsSkeleton />}>
      <SearchResults />
    </Suspense>
  );
}
