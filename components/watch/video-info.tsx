import { useFormatter, useTranslations } from "next-intl";
import { FollowButtons } from "@/components/channel/follow-buttons";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { VideoStats } from "@/components/video/video-card";
import { Link } from "@/i18n/navigation";
import type { ChannelDetails, VideoDetails } from "@/lib/api-types";
import type { Track } from "@/lib/track";
import { Comments } from "./comments";
import { Description } from "./description";
import { WatchActions } from "./watch-actions";

export function VideoInfo({
  video,
  track,
  channel,
  regionCode,
  now,
}: {
  video: VideoDetails;
  track: Track;
  channel: ChannelDetails | null;
  regionCode: string;
  now: number;
}) {
  const t = useTranslations("watch");
  const format = useFormatter();
  const restricted =
    video.blockedRegions?.includes(regionCode) ||
    (video.allowedRegions && !video.allowedRegions.includes(regionCode));

  return (
    <>
      <h1 className="mt-4 text-xl leading-snug font-semibold tracking-tight text-pretty">{video.title}</h1>
      {(!video.embeddable || restricted) && (
        <p className="mt-2 text-sm text-destructive">
          {t(video.embeddable ? "restricted" : "notEmbeddable")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href={`/channel/${video.channelId}`} className="flex items-center gap-3">
            <ChannelAvatar src={channel?.avatar ?? video.channelAvatar} className="size-10" />
            <span>
              <span className="block leading-tight font-semibold">{video.channelTitle}</span>
              {channel?.subscriberCount !== undefined && (
                <span className="text-sm text-muted-foreground">
                  {t("subscribers", {
                    count: channel.subscriberCount,
                    formatted: format.number(channel.subscriberCount, { notation: "compact" }),
                  })}
                </span>
              )}
            </span>
          </Link>
          <FollowButtons
            channel={{ id: video.channelId, title: video.channelTitle, avatar: channel?.avatar ?? video.channelAvatar }}
          />
        </div>
        <WatchActions track={track} likeCount={video.likeCount} />
      </div>
      <Description text={video.description}>
        <VideoStats video={video} now={now} />
      </Description>
      <Comments videoId={video.id} count={video.commentCount} />
    </>
  );
}
