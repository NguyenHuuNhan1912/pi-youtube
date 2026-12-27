"use client";

import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef } from "react";
import { CloseIcon, HeadphonesIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { currentTrack, usePlayerStore } from "@/stores/player.store";
import { PlaybackButtons, SeekBar } from "./playback-controls";
import { QueueButton } from "./queue-controls";

/** A black page with little more than the player, for long listening on a phone. */
export function ListeningScreen() {
  const t = useTranslations();
  const hydrated = useHydrated(usePlayerStore);
  const track = usePlayerStore(currentTrack);
  const error = usePlayerStore((state) => state.error);
  const dockRef = useRef<HTMLDivElement>(null);
  const ready = hydrated && track !== undefined;

  useLayoutEffect(() => {
    const element = dockRef.current;
    const { dockAt, undock, ...state } = usePlayerStore.getState();
    const current = currentTrack(state);
    if (!ready || !element || !current) return;
    dockAt({ element, kind: "listen", videoId: current.id }, current);
    return () => undock(element);
  }, [ready]);

  if (!hydrated) return null;
  if (!track) {
    return (
      <StateView
        icon={HeadphonesIcon}
        title={t("player.listenEmpty")}
        actions={
          <Button asChild>
            <Link href="/music">{t("nav.music")}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div
      data-theme="dark"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-8 bg-black text-foreground short:flex-row short:gap-4 short:px-4"
    >
      {/* YouTube requires players to be at least 200 by 200 pixels. */}
      <div ref={dockRef} className="aspect-video min-h-50 w-full max-w-2xl short:w-1/2" />
      <div className="w-full max-w-md min-w-0 px-6 short:flex-1 short:px-0">
        <h1 className="line-clamp-2 text-center text-lg font-semibold">{track.title || t("player.untitled")}</h1>
        <p role={error ? "alert" : undefined} className="mt-1 mb-5 truncate text-center text-sm text-muted-foreground">
          {error ? t(`player.errors.${error}`) : track.channelTitle}
        </p>
        <SeekBar />
        <div className="mt-3 flex justify-center">
          <PlaybackButtons large />
        </div>
        <div className="mt-5 flex items-center justify-center gap-2">
          <Button asChild variant="ghost">
            {/* Replaces this page, so that Back leaves the player running in the corner. */}
            <Link href={`/watch/${track.id}`} replace>
              <CloseIcon />
              {t("player.listenExit")}
            </Link>
          </Button>
          <QueueButton />
        </div>
      </div>
    </div>
  );
}
