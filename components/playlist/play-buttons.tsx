"use client";

import { useTranslations } from "next-intl";
import { PlayIcon, ShuffleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { Track } from "@/lib/track";
import { usePlayerStore } from "@/stores/player.store";

export function PlayButtons({ tracks }: { tracks: Track[] }) {
  const t = useTranslations();
  const disabled = tracks.length === 0;
  return (
    <>
      <Button disabled={disabled} onClick={() => usePlayerStore.getState().playAll(tracks)}>
        <PlayIcon />
        {t("playlists.playAll")}
      </Button>
      <Button
        variant="secondary"
        disabled={disabled}
        onClick={() => usePlayerStore.getState().playAll(tracks, { shuffle: true })}
      >
        <ShuffleIcon />
        {t("player.shuffle")}
      </Button>
    </>
  );
}
