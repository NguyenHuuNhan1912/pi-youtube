"use client";

import { useTranslations } from "next-intl";
import { CloseIcon, MusicIcon, NextIcon, PauseIcon, PlayIcon, PreviousIcon } from "@/components/icons";
import { audioManager } from "@/lib/player/audio-manager";
import { formatSeconds } from "@/lib/youtube/duration";
import { useAudioStore } from "@/stores/audio.store";
import { IconButton } from "./icon-button";
import { Range } from "./range";

/** Controls for the user's own music files. */
export default function AudioBar() {
  const t = useTranslations("player");
  const { tracks, currentId, playing, position, length } = useAudioStore();
  const track = tracks?.find((entry) => entry.id === currentId);

  return (
    <section
      aria-label={t("title")}
      className="fixed inset-x-2 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.5rem)] z-40 flex animate-in flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border bg-surface-elevated px-3 py-2 shadow-xl duration-200 fade-in-0 slide-in-from-bottom-4 md:left-[calc(var(--rail-w)+1rem)] md:right-4 md:flex-nowrap"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-foreground">
        <MusicIcon />
      </span>
      <p className="min-w-0 flex-1 truncate text-sm font-semibold md:max-w-60">{track?.title}</p>
      <div className="flex">
        <IconButton icon={PreviousIcon} label={t("previous")} onClick={() => audioManager.step(-1)} />
        <IconButton
          icon={playing ? PauseIcon : PlayIcon}
          label={t(playing ? "pause" : "play")}
          iconClassName="size-6 text-primary-text"
          onClick={() => audioManager.toggle()}
        />
        <IconButton icon={NextIcon} label={t("next")} onClick={() => audioManager.step(1)} />
      </div>
      <div className="order-last flex w-full items-center gap-2 font-numeric text-xs text-muted-foreground tabular-nums md:order-none md:w-auto md:flex-2">
        <span>{formatSeconds(position)}</span>
        <Range
          label={t("seek")}
          value={position}
          max={length}
          valueText={formatSeconds(position)}
          onChange={(seconds) => audioManager.seek(seconds)}
          className="flex-1"
        />
        <span>{formatSeconds(length)}</span>
      </div>
      <IconButton icon={CloseIcon} label={t("close")} onClick={() => audioManager.stop()} />
    </section>
  );
}
