import { getLocale, getTranslations } from "next-intl/server";
import { TrackRow } from "@/components/video/track-row";
import { localeRegions } from "@/i18n/routing";
import type { ChannelDetails, VideoSummary } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { getPlaylistVideos, getPopular } from "@/lib/youtube/api";

function Section({ title, videos }: { title: string; videos: VideoSummary[] }) {
  if (videos.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <ul className="-mx-2">
        {videos.map((video) => (
          <li key={video.id}>
            <TrackRow track={toTrack(video)} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** YouTube's API has no "related videos", so this says plainly where each list comes from. */
export async function Related({ videoId, channel }: { videoId: string; channel: ChannelDetails | null }) {
  const [t, hl] = await Promise.all([getTranslations("watch"), getLocale()]);
  const [uploads, popular] = await Promise.all([
    channel?.uploadsPlaylistId ? getPlaylistVideos(channel.uploadsPlaylistId, hl) : null,
    getPopular({ hl, regionCode: localeRegions[hl] }),
  ]);
  const others = (result: typeof uploads, limit: number) =>
    result?.ok ? result.data.items.filter(({ id }) => id !== videoId).slice(0, limit) : [];

  return (
    <div className="space-y-8">
      {channel && <Section title={t("moreFrom", { channel: channel.title })} videos={others(uploads, 6)} />}
      <Section title={t("popular")} videos={others(popular, 12)} />
    </div>
  );
}
