"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { VideoSummary } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { ChannelAvatar } from "./channel-avatar";
import { TrackThumbnail } from "./track-thumbnail";
import { VideoMenu } from "./video-menu";

export function VideoStats({ video, now }: { video: VideoSummary; now: number }) {
  const t = useTranslations("video");
  const format = useFormatter();
  return (
    <>
      {video.viewCount !== undefined && (
        <>
          {t("views", {
            count: video.viewCount,
            formatted: format.number(video.viewCount, { notation: "compact" }),
          })}
          <span aria-hidden> · </span>
        </>
      )}
      {video.publishedAt && (
        <time dateTime={video.publishedAt}>
          {format.relativeTime(new Date(video.publishedAt), now)}
        </time>
      )}
    </>
  );
}

export function VideoCard({
  video,
  now,
  eager = false,
  hideable = true,
}: {
  video: VideoSummary;
  now: number;
  eager?: boolean;
  hideable?: boolean;
}) {
  return (
    <li className="group offscreen-lazy relative min-w-0">
      <TrackThumbnail track={video} eager={eager} className="rounded-xl" />
      <div className="mt-3 flex gap-3">
        <Link href={`/channel/${video.channelId}`} tabIndex={-1} aria-hidden className="relative z-1 h-fit">
          <ChannelAvatar src={video.channelAvatar} />
        </Link>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold">
            <Link href={`/watch/${video.id}`} className="after:absolute after:inset-0">
              {video.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            <Link href={`/channel/${video.channelId}`} className="relative z-1 hover:text-foreground">
              {video.channelTitle}
            </Link>
          </p>
          <p className="truncate text-sm text-muted-foreground">
            <VideoStats video={video} now={now} />
          </p>
        </div>
        <VideoMenu track={toTrack(video)} hideable={hideable} className="relative z-1 -mt-1 -mr-1" />
      </div>
    </li>
  );
}
