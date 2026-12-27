"use client";

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { ExternalIcon, NextIcon, PreviousIcon } from "@/components/icons";
import { IconButton } from "@/components/player/icon-button";
import { QueueButton, RepeatButton, ShuffleButton } from "@/components/player/queue-controls";
import { Button } from "@/components/ui/button";
import { bareTrack } from "@/lib/track";
import { currentTrack, usePlayerStore } from "@/stores/player.store";

/** YouTube's player has no idea of our queue, so its controls sit below the video. */
function QueueBar() {
  const t = useTranslations();
  const { queue, index } = usePlayerStore();
  if (queue.length < 2) return null;
  const upNext = queue.at(index + 1);
  const { previous, next } = usePlayerStore.getState();

  return (
    <div className="mt-3 flex items-center gap-1 rounded-2xl bg-hover p-1.5 pl-4">
      <p className="min-w-0 flex-1 truncate text-sm">
        <span className="font-semibold">{t("player.queue")}</span>{" "}
        <span className="font-numeric text-muted-foreground">{index + 1}/{queue.length}</span>
        {upNext?.title && <span className="text-muted-foreground"> · {upNext.title}</span>}
      </p>
      <ShuffleButton />
      <IconButton icon={PreviousIcon} label={t("player.previous")} onClick={previous} />
      <IconButton icon={NextIcon} label={t("player.next")} onClick={() => next("user")} />
      <RepeatButton />
      <QueueButton />
    </div>
  );
}

/** Reserves the player's place on the page; the player itself lives in the root layout. */
export function WatchStage() {
  const t = useTranslations();
  const { videoId } = useParams<{ videoId: string }>();
  const ref = useRef<HTMLDivElement>(null);
  const error = usePlayerStore((state) => (currentTrack(state)?.id === videoId ? state.error : null));

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const { dockAt, undock } = usePlayerStore.getState();
    dockAt({ element, kind: "watch", videoId }, bareTrack(videoId));
    return () => undock(element);
  }, [videoId]);

  return (
    <>
      <div
        ref={ref}
        className="-mx-4 -mt-6 aspect-video bg-black sm:-mx-6 md:mx-0 md:mt-0 md:rounded-2xl"
      />
      <QueueBar />
      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-hover px-4 py-3">
          <p>{t(`player.errors.${error}`)}</p>
          <Button asChild variant="secondary" className="bg-surface-elevated">
            <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`} target="_blank" rel="noreferrer">
              {t("actions.openOnYouTube")}
              <ExternalIcon />
            </a>
          </Button>
        </div>
      )}
    </>
  );
}
