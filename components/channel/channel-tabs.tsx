"use client";

import { Tabs } from "radix-ui";
import { useFormatter, useTranslations } from "next-intl";
import { PlaylistIcon } from "@/components/icons";
import { PlaylistCard } from "@/components/playlist/playlist-card";
import { StateView } from "@/components/states/state-view";
import { YouTubeError } from "@/components/states/youtube-error";
import { LoadMore } from "@/components/video/load-more";
import { VideoFeed } from "@/components/video/video-feed";
import { VideoGrid, VideoGridSkeleton } from "@/components/video/video-grid";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { errorCode } from "@/lib/api-client";
import type { ChannelDetails, PlaylistSummary } from "@/lib/api-types";

function ChannelPlaylists({ channelId }: { channelId: string }) {
  const t = useTranslations("channel");
  const feed = useInfinitePage<PlaylistSummary>("/api/youtube/channel-playlists", { channelId });
  if (feed.isPending) return <VideoGridSkeleton count={4} />;
  if (feed.error && feed.items.length === 0) {
    return <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />;
  }
  if (feed.items.length === 0) {
    return <StateView icon={PlaylistIcon} headingLevel="h2" title={t("noPlaylists")} />;
  }
  return (
    <>
      <VideoGrid>
        {feed.items.map((playlist) => (
          <PlaylistCard
            key={playlist.id}
            href={`/playlist/${playlist.id}`}
            title={playlist.title}
            thumbnail={playlist.thumbnail}
            count={playlist.itemCount}
          />
        ))}
      </VideoGrid>
      {feed.hasNextPage && (
        <LoadMore pending={feed.isFetchingNextPage} onLoad={() => void feed.fetchNextPage()} />
      )}
    </>
  );
}

export function ChannelTabs({ channel }: { channel: ChannelDetails }) {
  const t = useTranslations("channel");
  const video = useTranslations("video");
  const format = useFormatter();
  const tabs = ["videos", "playlists", "about"] as const;

  return (
    <Tabs.Root defaultValue="videos">
      <Tabs.List className="mb-6 flex gap-6 border-b">
        {tabs.map((tab) => (
          <Tabs.Trigger
            key={tab}
            value={tab}
            className="-mb-px border-b-2 border-transparent pb-3 font-medium text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground"
          >
            {t(tab)}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="videos">
        {channel.uploadsPlaylistId ? (
          <VideoFeed path="/api/youtube/playlist-videos" params={{ playlistId: channel.uploadsPlaylistId }} />
        ) : (
          <YouTubeError code="notFound" />
        )}
      </Tabs.Content>
      <Tabs.Content value="playlists">
        <ChannelPlaylists channelId={channel.id} />
      </Tabs.Content>
      <Tabs.Content value="about" className="max-w-prose space-y-4">
        <p className="break-words whitespace-pre-line">{channel.description || t("noDescription")}</p>
        <p className="text-sm text-muted-foreground">
          {channel.publishedAt &&
            t("joined", { date: format.dateTime(new Date(channel.publishedAt), { dateStyle: "long" }) })}
          {channel.viewCount !== undefined && (
            <>
              <span aria-hidden> · </span>
              {video("views", { count: channel.viewCount, formatted: format.number(channel.viewCount) })}
            </>
          )}
        </p>
      </Tabs.Content>
    </Tabs.Root>
  );
}
