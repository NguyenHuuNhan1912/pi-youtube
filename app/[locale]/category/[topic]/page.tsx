import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/field";
import { ChartFeed } from "@/components/video/chart-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { TOPICS } from "@/lib/api-types";
import { isChartTopic } from "@/lib/youtube/api";

type Props = PageProps<"/[locale]/category/[topic]">;

export function generateStaticParams() {
  return TOPICS.map((topic) => ({ topic }));
}

async function readTopic(params: Props["params"]) {
  const { topic } = await params;
  return TOPICS.find((entry) => entry === topic);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = await readTopic(params);
  if (!topic) return {};
  const t = await getTranslations("nav");
  return { title: t(topic) };
}

async function TopicFeed({ params }: Pick<Props, "params">) {
  const topic = await readTopic(params);
  if (!topic) notFound();
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        title={t(`nav.${topic}`)}
        hint={t(isChartTopic(topic) ? "explore.chartHint" : "explore.weekHint")}
      />
      <Suspense fallback={<VideoGridSkeleton />}>
        <ChartFeed topic={topic} />
      </Suspense>
    </>
  );
}

export default function TopicPage({ params }: Props) {
  // An address outside the list above has to wait for its params, so it needs a boundary.
  return (
    <Suspense fallback={<VideoGridSkeleton />}>
      <TopicFeed params={params} />
    </Suspense>
  );
}
