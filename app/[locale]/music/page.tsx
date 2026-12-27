import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { FavoriteTracks, RecentlyPlayed } from "@/components/library/track-shelf";
import { MusicSearch } from "@/components/music/music-search";
import { MyAudio } from "@/components/music/my-audio";
import { PageHeader } from "@/components/ui/field";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { ChartFeed } from "@/components/video/chart-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { Link } from "@/i18n/navigation";
import { localeRegions } from "@/i18n/routing";
import { getTopic } from "@/lib/youtube/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("nav.music"), description: t("music.hint") };
}

/** Channels behind the music chart. Shares the chart's cache entry, so it costs no extra quota. */
async function ChartArtists() {
  await connection();
  const [t, hl] = await Promise.all([getTranslations("music"), getLocale()]);
  const chart = await getTopic("music", { hl, regionCode: localeRegions[hl] });
  if (!chart.ok) return null;
  const artists = [...new Map(chart.data.items.map((video) => [video.channelId, video])).values()];

  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-semibold tracking-tight">{t("artists")}</h2>
      <ul className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0">
        {artists.map((artist) => (
          <li key={artist.channelId} className="w-24 shrink-0 text-center">
            <Link href={`/channel/${artist.channelId}`} className="group block">
              <ChannelAvatar src={artist.channelAvatar} className="mx-auto size-20" />
              <span className="mt-2 line-clamp-2 text-sm font-medium group-hover:text-primary-text">
                {artist.channelTitle}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function MusicPage() {
  const t = useTranslations();
  return (
    <>
      <PageHeader title={t("nav.music")} hint={t("music.hint")} actions={<MusicSearch />} />
      <RecentlyPlayed />
      <FavoriteTracks />
      <MyAudio />
      <Suspense>
        <ChartArtists />
      </Suspense>
      <section>
        <h2 className="mb-4 text-lg font-semibold tracking-tight">{t("music.popular")}</h2>
        <Suspense fallback={<VideoGridSkeleton />}>
          <ChartFeed topic="music" />
        </Suspense>
      </section>
    </>
  );
}
