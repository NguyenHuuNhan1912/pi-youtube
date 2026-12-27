import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { ContinueWatching } from "@/components/library/track-shelf";
import { PageHeader } from "@/components/ui/field";
import { ChartFeed } from "@/components/video/chart-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { Link } from "@/i18n/navigation";
import { TOPICS } from "@/lib/api-types";
import { topicHref } from "@/lib/navigation";

export default function HomePage() {
  const t = useTranslations();

  return (
    <>
      <PageHeader title={t("home.popular")} hint={t("home.popularHint")} />
      <ul
        aria-label={t("nav.categories")}
        className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {TOPICS.map((topic) => (
          <li key={topic}>
            <Link
              href={topicHref(topic)}
              className="flex h-9 items-center rounded-full bg-hover px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:bg-primary-soft hover:text-primary-soft-foreground"
            >
              {t(`nav.${topic}`)}
            </Link>
          </li>
        ))}
      </ul>
      <ContinueWatching />
      <Suspense fallback={<VideoGridSkeleton />}>
        <ChartFeed />
      </Suspense>
    </>
  );
}
