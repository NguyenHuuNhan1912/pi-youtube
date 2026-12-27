"use client";

import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, ShareIcon } from "@/components/icons";
import { FollowButtons } from "@/components/channel/follow-buttons";
import { IconButton } from "@/components/player/icon-button";
import { YouTubeError } from "@/components/states/youtube-error";
import { LikeButton } from "@/components/watch/watch-actions";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSnappingPage } from "@/hooks/use-snapping-page";
import { useTrackActions } from "@/hooks/use-track-actions";
import { errorCode } from "@/lib/api-client";
import type { VideoDetails } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { currentTrack, usePlayerStore } from "@/stores/player.store";
import { ChannelAvatar } from "./channel-avatar";
import { TrackThumbnail } from "./track-thumbnail";
import { Bone } from "./video-grid";
import { VideoMenu } from "./video-menu";

/** Start loading more this many videos before the end. */
const LOAD_AHEAD = 3;

function Slide({
  video,
  active,
  context,
  onVisible,
}: {
  video: VideoDetails;
  active: boolean;
  context: VideoDetails[];
  onVisible: () => void;
}) {
  const t = useTranslations("actions");
  const slideRef = useRef<HTMLLIElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const track = toTrack(video);
  const { share } = useTrackActions(track);
  const latest = useRef({ track, context, onVisible });
  useLayoutEffect(() => {
    latest.current = { track, context, onVisible };
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && latest.current.onVisible(),
      { threshold: 0.6 },
    );
    if (slideRef.current) observer.observe(slideRef.current);
    return () => observer.disconnect();
  }, []);

  // Only the visible slide holds the player, so there is never a second iframe.
  useLayoutEffect(() => {
    const element = dockRef.current;
    if (!active || !element) return;
    const { dockAt, undock } = usePlayerStore.getState();
    dockAt(
      { element, kind: "shorts", videoId: latest.current.track.id },
      latest.current.track,
      latest.current.context.map(toTrack),
    );
    return () => undock(element);
  }, [active]);

  return (
    <li ref={slideRef} data-video={video.id} className="flex h-[calc(100dvh-var(--header-h)-var(--bottom-nav-h))] snap-start snap-always flex-col items-center justify-center gap-3 py-4">
      <div ref={dockRef} className="relative aspect-9/16 min-h-0 max-w-full flex-1 overflow-hidden rounded-2xl bg-black">
        <TrackThumbnail track={{ thumbnail: video.thumbnail }} className="aspect-auto size-full rounded-none opacity-60" />
      </div>
      <div className="w-full max-w-lg shrink-0">
        <h2 className="line-clamp-1 font-semibold">{video.title}</h2>
        <div className="mt-2 flex items-center gap-2">
          <ChannelAvatar src={video.channelAvatar} />
          <span className="min-w-0 flex-1 truncate text-sm">{video.channelTitle}</span>
          <LikeButton videoId={video.id} />
          <IconButton icon={ShareIcon} label={t("share")} onClick={() => void share()} className="bg-hover" />
          <VideoMenu track={track} className="size-9 bg-hover" />
        </div>
        <div className="mt-2">
          <FollowButtons channel={{ id: video.channelId, title: video.channelTitle, avatar: video.channelAvatar }} />
        </div>
      </div>
    </li>
  );
}

export function ShortsViewer() {
  const t = useTranslations("shorts");
  const feed = useInfinitePage<VideoDetails>("/api/youtube/shorts");
  const listRef = useRef<HTMLUListElement>(null);
  const showSlide = useSnappingPage(listRef);
  const [activeId, setActiveId] = useState<string | null>(null);
  const playingId = usePlayerStore((state) =>
    state.dock?.kind === "shorts" ? currentTrack(state)?.id : undefined,
  );

  const videos = [...new Map(feed.items.map((video) => [video.id, video])).values()];
  const index = Math.max(0, videos.findIndex(({ id }) => id === activeId));

  const show = (id: string | undefined) => {
    const slide = id && listRef.current?.querySelector(`[data-video="${CSS.escape(id)}"]`);
    if (slide) showSlide(slide);
  };

  const { hasNextPage, isFetching, fetchNextPage } = feed;
  const nearEnd = videos.length > 0 && index >= videos.length - LOAD_AHEAD;
  useEffect(() => {
    if (nearEnd && hasNextPage && !isFetching) void fetchNextPage();
    // Not on every state change: a page without new videos must not lead to a chain of requests.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, videos.length]);

  // When a short ends the queue moves on; bring that one into view.
  useEffect(() => {
    if (playingId && playingId !== activeId) show(playingId);
    // Only a change of what is playing should scroll, not the viewer's own scrolling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingId]);

  if (feed.isPending) return <Bone className="mx-auto aspect-9/16 h-[70dvh] rounded-2xl" />;
  if (feed.error && videos.length === 0) {
    return <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />;
  }
  if (videos.length === 0) return <YouTubeError code="notFound" />;

  return (
    // Cancels the page padding, so that the first video rests at the very top.
    <div className="relative mx-auto -my-6 max-w-2xl lg:-my-8">
      {/* Phones swipe; there the buttons would cover the player. */}
      <div className="sticky top-1/2 z-20 hidden h-0 flex-col items-end justify-center gap-2 md:flex">
        <IconButton
          icon={ChevronUpIcon}
          label={t("previous")}
          disabled={index === 0}
          onClick={() => show(videos[index - 1]?.id)}
          iconClassName="size-7"
          className="size-11 bg-surface-elevated"
        />
        <IconButton
          icon={ChevronDownIcon}
          label={t("next")}
          disabled={index === videos.length - 1}
          onClick={() => show(videos[index + 1]?.id)}
          iconClassName="size-7"
          className="size-11 bg-surface-elevated"
        />
      </div>
      <ul ref={listRef}>
        {videos.map((video) => (
          <Slide
            key={video.id}
            video={video}
            active={video.id === videos[index].id}
            context={videos}
            onVisible={() => setActiveId(video.id)}
          />
        ))}
      </ul>
    </div>
  );
}
