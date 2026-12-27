"use client";

import { useTranslations } from "next-intl";
import { PlaylistIcon, RepeatIcon, RepeatOneIcon, ShuffleIcon } from "@/components/icons";
import { usePlayerStore } from "@/stores/player.store";
import { IconButton } from "./icon-button";

const REPEAT_LABEL = { off: "repeatOff", all: "repeatAll", one: "repeatOne" } as const;

export function ShuffleButton() {
  const t = useTranslations("player");
  const active = usePlayerStore((state) => state.unshuffled !== null);
  return (
    <IconButton
      icon={ShuffleIcon}
      label={t("shuffle")}
      active={active}
      onClick={() => usePlayerStore.getState().toggleShuffle()}
    />
  );
}

export function RepeatButton() {
  const t = useTranslations("player");
  const repeat = usePlayerStore((state) => state.repeat);
  return (
    <IconButton
      icon={repeat === "one" ? RepeatOneIcon : RepeatIcon}
      label={t(REPEAT_LABEL[repeat])}
      active={repeat !== "off"}
      onClick={() => usePlayerStore.getState().cycleRepeat()}
    />
  );
}

export function QueueButton() {
  const t = useTranslations("player");
  return (
    <IconButton
      icon={PlaylistIcon}
      label={t("queue")}
      onClick={() => usePlayerStore.getState().setQueueOpen(true)}
    />
  );
}
