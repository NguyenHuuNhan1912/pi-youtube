"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { FiltersIcon, NoResultsIcon, SearchIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { YouTubeError } from "@/components/states/youtube-error";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { LoadMore } from "@/components/video/load-more";
import { TrackThumbnail } from "@/components/video/track-thumbnail";
import { VideoStats } from "@/components/video/video-card";
import { RowsSkeleton } from "@/components/video/video-grid";
import { VideoMenu } from "@/components/video/video-menu";
import { Link, useRouter } from "@/i18n/navigation";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { errorCode } from "@/lib/api-client";
import type { SearchItem } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { FILTER_OPTIONS, type FilterName, searchFiltersSchema } from "@/lib/youtube/search-filters";

const FILTER_NAMES = Object.keys(FILTER_OPTIONS) as FilterName[];

function Result({ item, now }: { item: SearchItem; now: number }) {
  const t = useTranslations();
  const format = useFormatter();
  const media = "w-36 rounded-xl sm:w-64 lg:w-80";

  if (item.kind === "channel") {
    const { channel } = item;
    return (
      <>
        <span className={cn("grid shrink-0 place-items-center", media)}>
          <ChannelAvatar src={channel.avatar} className="size-20 sm:size-28" />
        </span>
        <div className="min-w-0 flex-1 self-center">
          <h2 className="text-lg leading-snug font-semibold">
            <Link href={`/channel/${channel.id}`} className="after:absolute after:inset-0">{channel.title}</Link>
          </h2>
          {channel.subscriberCount !== undefined && (
            <p className="text-sm text-muted-foreground">
              {t("watch.subscribers", {
                count: channel.subscriberCount,
                formatted: format.number(channel.subscriberCount, { notation: "compact" }),
              })}
            </p>
          )}
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{channel.description}</p>
        </div>
      </>
    );
  }

  if (item.kind === "playlist") {
    const { playlist } = item;
    return (
      <>
        <TrackThumbnail track={playlist} className={media} />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 leading-snug font-semibold sm:text-lg">
            <Link href={`/playlist/${playlist.id}`} className="after:absolute after:inset-0">{playlist.title}</Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{playlist.channelTitle}</p>
          {playlist.itemCount !== undefined && (
            <p className="text-sm text-muted-foreground">{t("playlists.count", { count: playlist.itemCount })}</p>
          )}
        </div>
      </>
    );
  }

  const { video } = item;
  return (
    <>
      <TrackThumbnail track={video} className={media} />
      <div className="min-w-0 flex-1">
        <h2 className="line-clamp-2 leading-snug font-semibold sm:text-lg">
          <Link href={`/watch/${video.id}`} className="after:absolute after:inset-0">{video.title}</Link>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground"><VideoStats video={video} now={now} /></p>
        <Link
          href={`/channel/${video.channelId}`}
          className="relative z-1 mt-2 flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChannelAvatar src={video.channelAvatar} className="size-6" />
          {video.channelTitle}
        </Link>
        <p className="mt-2 hidden text-sm text-muted-foreground sm:line-clamp-2">{item.description}</p>
      </div>
      <VideoMenu track={toTrack(video)} className="relative z-1" />
    </>
  );
}

function Results({ query, filters }: { query: string; filters: Record<FilterName, string> }) {
  const t = useTranslations("filters");
  const feed = useInfinitePage<SearchItem>("/api/youtube/search", { q: query, ...filters });
  if (feed.isPending) return <RowsSkeleton />;
  if (feed.error && feed.items.length === 0) {
    return <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />;
  }
  if (feed.items.length === 0) {
    return (
      <StateView icon={NoResultsIcon} headingLevel="h2" title={t("noResults", { query })}>
        {t("noResultsHint")}
      </StateView>
    );
  }
  return (
    <>
      <ul className="space-y-5">
        {feed.items.map((item, index) => (
          <li key={index} className="group relative flex gap-3 sm:gap-5">
            <Result item={item} now={feed.dataUpdatedAt} />
          </li>
        ))}
      </ul>
      {/* Never automatic: every page is one of 100 searches a day. */}
      {feed.hasNextPage && (
        <LoadMore pending={feed.isFetchingNextPage} onLoad={() => void feed.fetchNextPage()} />
      )}
    </>
  );
}

export function SearchResults() {
  const t = useTranslations();
  const router = useRouter();
  const params = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const filters = searchFiltersSchema.parse(Object.fromEntries(params));
  const changed = FILTER_NAMES.some((name) => filters[name] !== FILTER_OPTIONS[name][0]);
  const [open, setOpen] = useState(changed);

  if (!query) {
    return (
      <StateView icon={SearchIcon} title={t("search.emptyTitle")}>
        {t("search.emptyBody")}
      </StateView>
    );
  }

  const setFilter = (name: FilterName, value: string) => {
    const next = Object.fromEntries(
      FILTER_NAMES.map((key) => [key, key === name ? value : filters[key]] as const).filter(
        ([key, entry]) => entry !== FILTER_OPTIONS[key][0],
      ),
    );
    router.replace({ pathname: "/search", query: { q: query, ...next } }, { scroll: false });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="min-w-0 text-xl font-semibold tracking-tight break-words">
          {t("filters.resultsFor", { query })}
        </h1>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <FiltersIcon className={changed ? "text-primary-text" : undefined} />
          {t("filters.title")}
        </Button>
      </div>
      {open && (
        <div className="mb-8 grid animate-in grid-cols-2 gap-4 duration-150 fade-in-0 sm:grid-cols-3 lg:grid-cols-6">
          {FILTER_NAMES.map((name) => (
            <Field key={name} label={t(`filters.${name}`)}>
              <Select value={filters[name]} onChange={(event) => setFilter(name, event.target.value)}>
                {FILTER_OPTIONS[name].map((option) => (
                  <option key={option} value={option}>{t(`filters.${option}`)}</option>
                ))}
              </Select>
            </Field>
          ))}
        </div>
      )}
      <Results query={query} filters={filters} />
    </div>
  );
}
