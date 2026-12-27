"use client";

import { useTranslations } from "next-intl";
import { TrackThumbnail } from "@/components/video/track-thumbnail";
import { VideoMenu } from "@/components/video/video-menu";
import { Link } from "@/i18n/navigation";
import type { Track } from "@/lib/track";
import { isFinished, progressOf, useHistoryStore } from "@/stores/history.store";
import { useLibraryStore } from "@/stores/library.store";

const LIMIT = 12;

/** A sideways-scrolling row. Renders nothing when there is nothing to show. */
export function TrackShelf({ title, href, tracks }: { title: string; href: string; tracks: (Track & { progress?: number })[] }) {
  const t = useTranslations();
  if (tracks.length === 0) return null;
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <Link href={href} className="text-sm text-primary-text hover:underline">
          {t("common.seeAll")}
        </Link>
      </div>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8">
        {tracks.slice(0, LIMIT).map((track) => (
          <li key={track.id} className="group relative w-56 shrink-0 snap-start">
            <TrackThumbnail track={track} progress={track.progress} className="rounded-xl" />
            <div className="mt-2 flex gap-1">
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-sm leading-snug font-semibold">
                  <Link href={`/watch/${track.id}`} className="after:absolute after:inset-0">
                    {track.title || t("player.untitled")}
                  </Link>
                </h3>
                <p className="truncate text-sm text-muted-foreground">{track.channelTitle}</p>
              </div>
              <VideoMenu track={track} className="relative z-1 -mt-1" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ContinueWatching() {
  const t = useTranslations("history");
  const entries = useHistoryStore((state) => state.entries);
  return (
    <TrackShelf
      title={t("continue")}
      href="/history"
      tracks={entries
        .filter((entry) => entry.position > 10 && !isFinished(entry))
        .map((entry) => ({ ...entry, progress: progressOf(entry) }))}
    />
  );
}

export function RecentlyPlayed() {
  const t = useTranslations("music");
  const entries = useHistoryStore((state) => state.entries);
  return <TrackShelf title={t("recent")} href="/history" tracks={entries} />;
}

export function FavoriteTracks() {
  const t = useTranslations("music");
  const favorites = useLibraryStore((state) => state.favorites);
  return <TrackShelf title={t("favorites")} href="/favorites" tracks={favorites} />;
}
