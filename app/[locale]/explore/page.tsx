import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/field";
import { ChartFeed } from "@/components/video/chart-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { Link } from "@/i18n/navigation";
import { TOPICS } from "@/lib/api-types";
import { topicHref, topicIcons } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("nav.explore"), description: t("explore.hint") };
}

export default function ExplorePage() {
  const t = useTranslations();
  return (
    <>
      <PageHeader title={t("nav.explore")} hint={t("explore.hint")} />
      <ul className="mb-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TOPICS.map((topic) => {
          const Icon = topicIcons[topic];
          return (
            <li key={topic}>
              <Link
                href={topicHref(topic)}
                className="flex h-20 items-center gap-3 rounded-2xl bg-hover px-4 font-semibold transition-colors duration-150 hover:bg-primary-soft hover:text-primary-soft-foreground sm:h-24 sm:px-5"
              >
                <Icon className="size-7 shrink-0 text-primary-text" />
                <span className="min-w-0 break-words">{t(`nav.${topic}`)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <h2 className="mb-4 text-lg font-semibold tracking-tight">{t("home.popular")}</h2>
      <Suspense fallback={<VideoGridSkeleton />}>
        <ChartFeed />
      </Suspense>
    </>
  );
}
