"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "cn";
import { ConnectLink } from "@/components/auth/connect-link";
import { SubscriptionsIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { VideoFeed } from "@/components/video/video-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { Link } from "@/i18n/navigation";
import { useHydrated } from "@/hooks/use-hydrated";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSession } from "@/hooks/use-session";
import type { ChannelSummary } from "@/lib/api-types";
import { type FollowedChannel, useLibraryStore } from "@/stores/library.store";

/** The feed endpoint reads at most this many channels per request. */
const FEED_CHANNEL_LIMIT = 30;

export function SubscriptionFeed() {
  const t = useTranslations();
  const hydrated = useHydrated(useLibraryStore);
  const local = useLibraryStore((state) => state.channels);
  const { ready, canRead } = useSession();
  const subscriptions = useInfinitePage<ChannelSummary>("/api/me/subscriptions", {}, { enabled: canRead });
  const [selected, setSelected] = useState<string | null>(null);

  if (!hydrated || !ready || (canRead && subscriptions.isPending)) return <VideoGridSkeleton />;

  const localIds = new Set(local.map(({ id }) => id));
  const channels: FollowedChannel[] = [
    ...local,
    ...subscriptions.items.filter(({ id }) => !localIds.has(id)),
  ];
  if (channels.length === 0) {
    return (
      <StateView
        icon={SubscriptionsIcon}
        headingLevel="h2"
        title={t("feed.emptyTitle")}
        actions={
          <>
            <Button asChild>
              <Link href="/explore">{t("nav.explore")}</Link>
            </Button>
            <Button asChild variant="secondary">
              <ConnectLink access="read">{t("account.connect")}</ConnectLink>
            </Button>
          </>
        }
      >
        {t("feed.emptyBody")}
      </StateView>
    );
  }

  const channelIds = selected ?? channels.slice(0, FEED_CHANNEL_LIMIT).map(({ id }) => id).join(",");
  const chip = (active: boolean) =>
    cn(
      "flex h-10 shrink-0 items-center gap-2 rounded-full px-3 text-sm transition-colors duration-150",
      active ? "bg-primary-soft font-semibold text-primary-soft-foreground" : "bg-hover hover:text-primary-text",
    );

  return (
    <>
      <div role="group" aria-label={t("feed.filter")} className="mb-6 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
        <button type="button" aria-pressed={!selected} onClick={() => setSelected(null)} className={chip(!selected)}>
          {t("feed.all")}
        </button>
        {channels.map((channel) => (
          <button
            key={channel.id}
            type="button"
            aria-pressed={selected === channel.id}
            title={t(localIds.has(channel.id) ? "feed.local" : "feed.youtube")}
            onClick={() => setSelected(channel.id)}
            className={chip(selected === channel.id)}
          >
            <ChannelAvatar src={channel.avatar} className="size-6" />
            <span className="max-w-40 truncate">{channel.title}</span>
          </button>
        ))}
      </div>
      <VideoFeed key={channelIds} path="/api/youtube/feed" params={{ channelIds }} />
    </>
  );
}
