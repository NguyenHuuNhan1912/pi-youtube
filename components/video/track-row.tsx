"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "cn";
import { Link } from "@/i18n/navigation";
import type { Track } from "@/lib/track";
import { TrackThumbnail } from "./track-thumbnail";
import { type MenuAction, VideoMenu } from "./video-menu";

/** One saved video in a list. */
export function TrackRow({
  track,
  progress,
  note,
  dimmed,
  menu,
  onRemove,
  compact = false,
}: {
  track: Track;
  progress?: number;
  note?: ReactNode;
  dimmed?: boolean;
  menu?: MenuAction[];
  onRemove?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("player");
  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-hover",
        dimmed && "opacity-60",
      )}
    >
      <TrackThumbnail
        track={track}
        progress={progress}
        className={compact ? "w-36" : "w-32 sm:w-44"}
      />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold">
          <Link href={`/watch/${track.id}`} className="after:absolute after:inset-0">
            {track.title || t("untitled")}
          </Link>
        </p>
        {track.channelTitle && (
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{track.channelTitle}</p>
        )}
        {note && <p className="truncate text-sm text-muted-foreground">{note}</p>}
      </div>
      <VideoMenu track={track} extra={menu} onRemove={onRemove} className="relative z-1" />
    </div>
  );
}
