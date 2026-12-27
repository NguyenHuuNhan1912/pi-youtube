import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChannelTabs } from "@/components/channel/channel-tabs";
import { FollowButtons } from "@/components/channel/follow-buttons";
import { YouTubeError } from "@/components/states/youtube-error";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { getChannel } from "@/lib/youtube/api";
import { CHANNEL_ID } from "@/lib/youtube/ids";

type Props = PageProps<"/[locale]/channel/[channelId]">;

async function loadChannel(params: Props["params"]) {
  const { channelId } = await params;
  if (!CHANNEL_ID.test(channelId)) notFound();
  await connection();
  return getChannel(channelId);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadChannel(params);
  if (!result.ok) return { robots: { index: false } };
  return { title: result.data.title, description: result.data.description.slice(0, 160) };
}

async function Channel({ params }: Pick<Props, "params">) {
  const result = await loadChannel(params);
  if (!result.ok) return <YouTubeError code={result.code} />;
  const channel = result.data;
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const compact = (value: number) => format.number(value, { notation: "compact" });

  return (
    <>
      {channel.banner && (
        // The suffix asks Google's image server for a wide JPEG; the bare URL is small. Like the
        // avatars, banners are often refused with a 429 when the request carries a referrer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`${channel.banner}=w1707-rj`}
          alt=""
          referrerPolicy="no-referrer"
          className="mb-6 aspect-6/1 w-full rounded-2xl bg-hover object-cover"
        />
      )}
      <header className="mb-8 flex flex-wrap items-center gap-5">
        <ChannelAvatar src={channel.avatar} className="size-20 sm:size-28" />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{channel.title}</h1>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">
            {channel.subscriberCount !== undefined &&
              t("watch.subscribers", { count: channel.subscriberCount, formatted: compact(channel.subscriberCount) })}
            {channel.videoCount !== undefined && (
              <>
                <span aria-hidden> · </span>
                {t("channel.videoCount", { count: channel.videoCount, formatted: compact(channel.videoCount) })}
              </>
            )}
          </p>
          <FollowButtons channel={{ id: channel.id, title: channel.title, avatar: channel.avatar }} />
        </div>
      </header>
      <ChannelTabs channel={channel} />
    </>
  );
}

export default function ChannelPage({ params }: Props) {
  return (
    <Suspense fallback={<VideoGridSkeleton />}>
      <Channel params={params} />
    </Suspense>
  );
}
