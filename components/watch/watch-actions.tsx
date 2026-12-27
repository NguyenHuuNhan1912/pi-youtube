"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect } from "react";
import { ConnectLink } from "@/components/auth/connect-link";
import { ClockIcon, HeadphonesIcon, LikeIcon, PlaylistIcon, ShareIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { VideoMenu } from "@/components/video/video-menu";
import { useTrackActions } from "@/hooks/use-track-actions";
import { useYouTubeToggle } from "@/hooks/use-youtube-toggle";
import { Link } from "@/i18n/navigation";
import type { Track } from "@/lib/track";
import { useLibraryStore } from "@/stores/library.store";
import { usePlayerStore } from "@/stores/player.store";
import { useUiStore } from "@/stores/ui.store";

export function LikeButton({ videoId, likeCount }: { videoId: string; likeCount?: number }) {
  const t = useTranslations("watch");
  const format = useFormatter();
  const { on, canManage, pending, toggle } = useYouTubeToggle("rating", "liked", { videoId });
  const label = t(canManage ? (on ? "unlike" : "like") : "likeConnect");
  const content = (
    <>
      <LikeIcon className={on ? "text-primary-text" : undefined} />
      {likeCount !== undefined && (
        <span className="font-numeric">{format.number(likeCount, { notation: "compact" })}</span>
      )}
    </>
  );

  return canManage ? (
    <Button
      variant="secondary"
      aria-label={label}
      title={label}
      aria-pressed={on}
      disabled={pending}
      onClick={toggle}
      className="rounded-full"
    >
      {content}
    </Button>
  ) : (
    <Button asChild variant="secondary" className="rounded-full">
      <ConnectLink access="manage" aria-label={label} title={label}>
        {content}
      </ConnectLink>
    </Button>
  );
}

export function WatchActions({ track, likeCount }: { track: Track; likeCount?: number }) {
  const t = useTranslations("actions");
  const player = useTranslations("player");
  const actions = useTrackActions(track);
  const saved = useLibraryStore((state) => state.watchLater.some(({ id }) => id === track.id));

  // The player started with only an ID; give it the details now that they are here.
  useEffect(() => usePlayerStore.getState().updateTrack(track), [track]);

  return (
    <div className="-mx-4 flex max-w-[100vw] items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      <LikeButton videoId={track.id} likeCount={likeCount} />
      <Button asChild variant="secondary" className="rounded-full">
        <Link href="/listen" replace>
          <HeadphonesIcon />
          {player("listen")}
        </Link>
      </Button>
      <Button variant="secondary" className="rounded-full" onClick={() => void actions.share()}>
        <ShareIcon />
        {t("share")}
      </Button>
      <Button
        variant="secondary"
        className="rounded-full"
        aria-pressed={saved}
        onClick={() => actions.toggleSaved("watchLater", saved)}
      >
        <ClockIcon className={saved ? "text-primary-text" : undefined} />
        {t(saved ? "watchLaterRemove" : "watchLaterAdd")}
      </Button>
      <Button
        variant="secondary"
        className="rounded-full"
        onClick={() => useUiStore.getState().openSaveDialog(track)}
      >
        <PlaylistIcon />
        {t("saveToPlaylist")}
      </Button>
      <VideoMenu track={track} className="size-9 bg-hover" />
    </div>
  );
}
