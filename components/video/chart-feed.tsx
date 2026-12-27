import { getLocale } from "next-intl/server";
import { YouTubeError } from "@/components/states/youtube-error";
import { localeRegions } from "@/i18n/routing";
import type { Topic } from "@/lib/api-types";
import { requestTime } from "@/lib/server/request-time";
import { getPopular, getTopic, isChartTopic } from "@/lib/youtube/api";
import { VideoFeed } from "./video-feed";

/** The first page comes with the HTML; the browser loads the rest. */
export async function ChartFeed({ topic }: { topic?: Topic }) {
  // The API key belongs to the running server, not to the build.
  const now = await requestTime();
  const hl = await getLocale();
  const region = { hl, regionCode: localeRegions[hl] };
  const result = topic ? await getTopic(topic, region) : await getPopular(region);
  if (!result.ok) return <YouTubeError code={result.code} />;

  return (
    <VideoFeed
      path={topic ? "/api/youtube/topic" : "/api/youtube/popular"}
      params={topic && { topic }}
      initial={result.data}
      now={now}
      // Topics without a chart use the scarce search quota, so more is loaded only on request.
      auto={!topic || isChartTopic(topic)}
    />
  );
}
