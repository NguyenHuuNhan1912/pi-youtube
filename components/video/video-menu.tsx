"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";
import {
  type AppIcon,
  ClockIcon,
  ExternalIcon,
  HeartIcon,
  HideIcon,
  MoreIcon,
  PlaylistIcon,
  PlayNextIcon,
  QueueAddIcon,
  ShareIcon,
  TrashIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTrackActions } from "@/hooks/use-track-actions";
import type { Track } from "@/lib/track";
import { useLibraryStore } from "@/stores/library.store";
import { useUiStore } from "@/stores/ui.store";

export type MenuAction = { icon: AppIcon; label: string; onSelect: () => void };

export function VideoMenu({
  track,
  extra = [],
  onRemove,
  hideable = false,
  className,
}: {
  track: Track;
  extra?: MenuAction[];
  /** Offers "remove from list" when the video is shown in one. */
  onRemove?: () => void;
  hideable?: boolean;
  className?: string;
}) {
  const t = useTranslations();
  const actions = useTrackActions(track);
  const inWatchLater = useLibraryStore((state) => state.watchLater.some(({ id }) => id === track.id));
  const inFavorites = useLibraryStore((state) => state.favorites.some(({ id }) => id === track.id));

  const groups: MenuAction[][] = [
    [
      ...extra,
      { icon: PlayNextIcon, label: t("actions.playNext"), onSelect: actions.playNext },
      { icon: QueueAddIcon, label: t("actions.addToQueue"), onSelect: actions.addToQueue },
    ],
    [
      {
        icon: ClockIcon,
        label: t(inWatchLater ? "actions.watchLaterRemove" : "actions.watchLaterAdd"),
        onSelect: () => actions.toggleSaved("watchLater", inWatchLater),
      },
      {
        icon: HeartIcon,
        label: t(inFavorites ? "actions.favoriteRemove" : "actions.favoriteAdd"),
        onSelect: () => actions.toggleSaved("favorites", inFavorites),
      },
      {
        icon: PlaylistIcon,
        label: t("actions.saveToPlaylist"),
        onSelect: () => useUiStore.getState().openSaveDialog(track),
      },
    ],
    [
      { icon: ShareIcon, label: t("actions.share"), onSelect: () => void actions.share() },
      {
        icon: ExternalIcon,
        label: t("actions.openOnYouTube"),
        onSelect: () =>
          window.open(
            `https://www.youtube.com/watch?v=${encodeURIComponent(track.id)}`,
            "_blank",
            "noopener",
          ),
      },
      ...(hideable ? [{ icon: HideIcon, label: t("actions.hide"), onSelect: actions.hide }] : []),
      ...(onRemove ? [{ icon: TrashIcon, label: t("actions.remove"), onSelect: onRemove }] : []),
    ],
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("common.more", { title: track.title || t("player.untitled") })}
          className={cn("shrink-0 rounded-full", className)}
        >
          <MoreIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5">
        {groups.map((group, index) => (
          <div key={index}>
            {index > 0 && <DropdownMenuSeparator />}
            {group.map(({ icon: Icon, label, onSelect }) => (
              <DropdownMenuItem key={label} onSelect={onSelect}>
                <Icon />
                {label}
              </DropdownMenuItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
