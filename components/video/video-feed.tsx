"use client";

import { useInfinitePage } from "@/hooks/use-infinite-page";
import { errorCode } from "@/lib/api-client";
import type { Page, VideoSummary } from "@/lib/api-types";
import { useLibraryStore } from "@/stores/library.store";
import { YouTubeError } from "@/components/states/youtube-error";
import { LoadMore } from "./load-more";
import { VideoCard } from "./video-card";
import { VideoGrid, VideoGridSkeleton } from "./video-grid";

/** A grid of videos that keeps loading pages from one API resource. */
export function VideoFeed({
  path,
  params,
  initial,
  now,
  auto = true,
}: {
  path: string;
  params?: Record<string, string>;
  initial?: Page<VideoSummary>;
  /** The server's clock, so relative dates match during hydration. */
  now?: number;
  auto?: boolean;
}) {
  const feed = useInfinitePage<VideoSummary>(path, params, { initial });
  const hidden = useLibraryStore((state) => state.hiddenVideos);

  if (feed.isPending) return <VideoGridSkeleton />;
  if (feed.error && feed.items.length === 0) {
    return <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />;
  }

  // YouTube can repeat a video on a later page.
  const videos = [...new Map(feed.items.map((video) => [video.id, video])).values()].filter(
    (video) => !hidden.includes(video.id),
  );
  if (videos.length === 0) return <YouTubeError code="notFound" />;

  return (
    <>
      <VideoGrid>
        {videos.map((video, index) => (
          <VideoCard key={video.id} video={video} now={now ?? feed.dataUpdatedAt} eager={index < 4} />
        ))}
      </VideoGrid>
      {feed.hasNextPage && (
        <LoadMore
          auto={auto && !feed.error}
          pending={feed.isFetchingNextPage}
          onLoad={() => void feed.fetchNextPage()}
        />
      )}
    </>
  );
}
