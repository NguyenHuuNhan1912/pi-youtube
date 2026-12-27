"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";
import { CloseIcon, PlaylistIcon, TrashIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { TrackThumbnail } from "@/components/video/track-thumbnail";
import { usePlayerStore } from "@/stores/player.store";
import { IconButton } from "./icon-button";
import { RepeatButton, ShuffleButton } from "./queue-controls";
import { ReorderList } from "./reorder-list";

export default function QueueSheet() {
  const t = useTranslations("queue");
  const common = useTranslations("common");
  const player = useTranslations("player");
  const { queue, index, active } = usePlayerStore();
  const { setQueueOpen, setQueueOrder, clearQueue, jumpTo, removeFromQueue } =
    usePlayerStore.getState();

  return (
    <Sheet open onOpenChange={setQueueOpen}>
      <SheetContent
        showCloseButton={false}
        className="w-[min(26rem,100vw)] gap-0 border-l-0 [--row-bg:var(--background)] data-[state=open]:duration-250 sm:max-w-none"
      >
        <div className="flex h-(--header-h) shrink-0 items-center gap-1 pr-2 pl-5">
          <SheetTitle className="flex-1 text-lg">{t("title")}</SheetTitle>
          <ShuffleButton />
          <RepeatButton />
          <IconButton
            icon={TrashIcon}
            label={t("clear")}
            disabled={queue.length === 0}
            onClick={clearQueue}
          />
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label={common("close")}>
              <CloseIcon />
            </Button>
          </SheetClose>
        </div>
        <SheetDescription className="sr-only">{t("emptyHint")}</SheetDescription>
        <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-6">
          {queue.length === 0 ? (
            <StateView icon={PlaylistIcon} headingLevel="h2" title={t("empty")}>
              {t("emptyHint")}
            </StateView>
          ) : (
            <ReorderList
              items={queue}
              keyOf={(track) => track.id}
              titleOf={(track) => track.title || player("untitled")}
              onReorder={setQueueOrder}
            >
              {(track, position) => {
                const current = active && position === index;
                const title = track.title || player("untitled");
                return (
                  <div
                    className={cn(
                      "flex items-center gap-1 rounded-xl p-1.5",
                      current ? "bg-primary-soft text-primary-soft-foreground" : "hover:bg-hover",
                    )}
                  >
                    <button
                      type="button"
                      aria-current={current || undefined}
                      onClick={() => jumpTo(position)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <TrackThumbnail track={track} className="w-20" />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm leading-snug font-medium">{title}</span>
                        <span className="block truncate text-xs opacity-75">{track.channelTitle}</span>
                      </span>
                    </button>
                    <IconButton
                      icon={CloseIcon}
                      label={t("remove", { title })}
                      size="icon-sm"
                      onClick={() => removeFromQueue(track.id)}
                    />
                  </div>
                );
              }}
            </ReorderList>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
