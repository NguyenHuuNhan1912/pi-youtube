"use client";

import { useTranslations } from "next-intl";
import { FollowIcon, FollowingIcon, SubscriptionsIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useYouTubeToggle } from "@/hooks/use-youtube-toggle";
import { type FollowedChannel, useLibraryStore } from "@/stores/library.store";

function SubscribeButton({ channelId }: { channelId: string }) {
  const t = useTranslations("watch");
  const { on, canManage, pending, toggle } = useYouTubeToggle("subscription", "subscribed", { channelId });
  if (!canManage) return null;
  return (
    <Button variant="secondary" aria-pressed={on} disabled={pending} onClick={toggle} className="rounded-full">
      <SubscriptionsIcon />
      {t(on ? "subscribed" : "subscribe")}
    </Button>
  );
}

/** Follow is kept on this device; subscribing changes the user's YouTube account. */
export function FollowButtons({ channel }: { channel: FollowedChannel }) {
  const t = useTranslations("watch");
  const following = useLibraryStore((state) => state.channels.some(({ id }) => id === channel.id));
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={following ? "secondary" : "default"}
        aria-pressed={following}
        onClick={() => useLibraryStore.getState().toggleChannel(channel)}
        className="rounded-full"
      >
        {following ? <FollowingIcon /> : <FollowIcon />}
        {t(following ? "following" : "follow")}
      </Button>
      <SubscribeButton channelId={channel.id} />
    </div>
  );
}
