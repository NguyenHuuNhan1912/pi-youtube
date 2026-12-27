"use client";

import { useTranslations } from "next-intl";
import { CloseIcon, HeadphonesIcon, MutedIcon, RestoreIcon, VolumeIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { youtubeManager } from "@/lib/player/youtube-manager";
import { currentTrack, usePlayerStore } from "@/stores/player.store";
import { IconButton } from "./icon-button";
import { PlaybackButtons, SeekBar } from "./playback-controls";
import { QueueButton } from "./queue-controls";
import { Range } from "./range";

function VolumeControl() {
  const t = useTranslations("player");
  const volume = usePlayerStore((state) => state.volume);
  const muted = usePlayerStore((state) => state.muted);

  return (
    <div className="hidden items-center sm:flex">
      <IconButton
        icon={muted ? MutedIcon : VolumeIcon}
        label={t(muted ? "unmute" : "mute")}
        onClick={() => youtubeManager.setVolume(volume, !muted)}
      />
      <Range
        label={t("volume")}
        value={muted ? 0 : volume}
        max={100}
        valueText={`${Math.round(muted ? 0 : volume)}%`}
        onChange={(value) => youtubeManager.setVolume(Math.round(value), false)}
        className="w-14"
      />
    </div>
  );
}

/** Sits below the video, never on top of it. */
export function MiniControls() {
  const t = useTranslations("player");
  const track = usePlayerStore(currentTrack);
  const error = usePlayerStore((state) => state.error);
  if (!track) return null;

  return (
    <div className="px-3 pt-2 pb-2">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{track.title || t("untitled")}</p>
          <p role={error ? "alert" : undefined} className="truncate text-xs text-muted-foreground">
            {error ? t(`errors.${error}`) : track.channelTitle}
          </p>
        </div>
        <Link
          href="/listen"
          aria-label={t("listen")}
          title={t("listen")}
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-hover"
        >
          <HeadphonesIcon />
        </Link>
        <Link
          href={`/watch/${track.id}`}
          aria-label={t("restore")}
          title={t("restore")}
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-hover"
        >
          <RestoreIcon />
        </Link>
        <IconButton
          icon={CloseIcon}
          label={t("close")}
          size="icon-sm"
          onClick={() => usePlayerStore.getState().close()}
        />
      </div>
      <SeekBar />
      <div className="flex items-center justify-between">
        <PlaybackButtons />
        <div className="flex">
          <VolumeControl />
          <QueueButton />
        </div>
      </div>
    </div>
  );
}
