import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { YouTubeError } from "@/components/states/youtube-error";
import { Bone, RowsSkeleton } from "@/components/video/video-grid";
import { Related } from "@/components/watch/related";
import { VideoInfo } from "@/components/watch/video-info";
import { WatchStage } from "@/components/watch/watch-stage";
import { localeRegions } from "@/i18n/routing";
import { requestTime } from "@/lib/server/request-time";
import { toTrack } from "@/lib/track";
import { getChannel, getVideo } from "@/lib/youtube/api";
import { VIDEO_ID } from "@/lib/youtube/ids";

type Props = PageProps<"/[locale]/watch/[videoId]">;

async function loadVideo(params: Props["params"]) {
  const { videoId } = await params;
  if (!VIDEO_ID.test(videoId)) notFound();
  await connection();
  return getVideo(videoId, await getLocale());
}

async function loadChannel(params: Props["params"]) {
  const video = await loadVideo(params);
  if (!video.ok) return null;
  const channel = await getChannel(video.data.channelId);
  return channel.ok ? channel.data : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadVideo(params);
  if (!result.ok) return { robots: { index: false } };
  const { title, description, thumbnail } = result.data;
  const summary = description.slice(0, 160);
  return {
    title,
    description: summary,
    openGraph: { type: "video.other", title, description: summary, images: thumbnail },
  };
}

async function Info({ params }: Pick<Props, "params">) {
  const [video, channel, now] = await Promise.all([
    loadVideo(params),
    loadChannel(params),
    requestTime(),
  ]);
  // The player needs no API key, so it keeps working above this message.
  if (!video.ok) return <YouTubeError code={video.code} />;
  return (
    <VideoInfo
      key={video.data.id}
      video={video.data}
      track={toTrack(video.data)}
      channel={channel}
      regionCode={localeRegions[await getLocale()]}
      now={now}
    />
  );
}

async function Aside({ params }: Pick<Props, "params">) {
  const channel = await loadChannel(params);
  const { videoId } = await params;
  return <Related videoId={videoId} channel={channel} />;
}

export default function WatchPage({ params }: Props) {
  return (
    <div className="mx-auto grid max-w-[110rem] gap-8 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        <Suspense fallback={<div className="-mx-4 -mt-6 aspect-video bg-black sm:-mx-6 md:mx-0 md:mt-0 md:rounded-2xl" />}>
          <WatchStage />
        </Suspense>
        <Suspense
          fallback={
            <div aria-hidden className="mt-4 space-y-4">
              <Bone className="h-6 max-w-xl rounded" />
              <Bone className="h-10 max-w-sm rounded-full" />
              <Bone className="h-24 rounded-2xl" />
            </div>
          }
        >
          <Info params={params} />
        </Suspense>
      </div>
      <aside className="min-w-0">
        <Suspense fallback={<RowsSkeleton />}>
          <Aside params={params} />
        </Suspense>
      </aside>
    </div>
  );
}
