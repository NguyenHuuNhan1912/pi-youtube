"use client";

import { useTranslations } from "next-intl";
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from "@/components/icons";
import { youtubeManager } from "@/lib/player/youtube-manager";
import { formatSeconds } from "@/lib/youtube/duration";
import { usePlayerStore } from "@/stores/player.store";
import { IconButton } from "./icon-button";
import { RepeatButton, ShuffleButton } from "./queue-controls";
import { Range } from "./range";

export function SeekBar() {
  const t = useTranslations("player");
  const position = usePlayerStore((state) => state.position);
  const length = usePlayerStore((state) => state.length);

  return (
    <div className="flex items-center gap-2 font-numeric text-xs text-muted-foreground tabular-nums">
      <span>{formatSeconds(position)}</span>
      <Range
        label={t("seek")}
        value={position}
        max={length}
        valueText={formatSeconds(position)}
        onChange={(seconds) => youtubeManager.seek(seconds)}
        className="flex-1"
      />
      <span>{formatSeconds(length)}</span>
    </div>
  );
}

export function PlaybackButtons({ large = false }: { large?: boolean }) {
  const t = useTranslations("player");
  const playing = usePlayerStore((state) => state.status === "playing");
  const { previous, next } = usePlayerStore.getState();
  const size = large ? "size-12" : undefined;

  return (
    <div className={large ? "flex items-center gap-2" : "flex"}>
      <ShuffleButton />
      <IconButton
        icon={PreviousIcon}
        label={t("previous")}
        className={size}
        iconClassName={large ? "size-7" : undefined}
        onClick={previous}
      />
      <IconButton
        icon={playing ? PauseIcon : PlayIcon}
        label={t(playing ? "pause" : "play")}
        className={large ? "size-16" : undefined}
        iconClassName={large ? "size-11 text-primary-text" : "size-6 text-primary-text"}
        onClick={() => youtubeManager.toggle()}
      />
      <IconButton
        icon={NextIcon}
        label={t("next")}
        className={size}
        iconClassName={large ? "size-7" : undefined}
        onClick={() => next("user")}
      />
      <RepeatButton />
    </div>
  );
}
