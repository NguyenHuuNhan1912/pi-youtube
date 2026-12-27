"use client";

import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "cn";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { useRouter } from "@/i18n/navigation";
import { youtubeManager } from "@/lib/player/youtube-manager";
import { currentTrack, type Dock, usePlayerStore } from "@/stores/player.store";
import { MiniControls } from "./mini-controls";

/**
 * Lays the frame exactly over the dock: in page coordinates so it scrolls with the page,
 * except on the listening screen, which is fixed to the window.
 */
function useDocking(dock: Dock | null) {
  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || !dock) return;

    const scrolls = dock.kind !== "listen";
    const place = () => {
      const rect = dock.element.getBoundingClientRect();
      Object.assign(frame.style, {
        left: `${rect.left + (scrolls ? window.scrollX : 0)}px`,
        top: `${rect.top + (scrolls ? window.scrollY : 0)}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(dock.element);
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      frame.removeAttribute("style");
    };
  }, [dock]);

  return frameRef;
}

/**
 * The single player of the app. It lives in the root layout and only changes its
 * position, because moving an iframe in the DOM would reload it.
 */
export default function PlayerFrame() {
  const t = useTranslations("player");
  const router = useRouter();
  const hostRef = useRef<HTMLDivElement>(null);
  const dock = usePlayerStore((state) => state.dock);
  const loadCount = usePlayerStore((state) => state.load.count);
  const videoId = usePlayerStore((state) => currentTrack(state)?.id);
  const frameRef = useDocking(dock);
  useWakeLock(usePlayerStore((state) => state.status === "playing"));

  useEffect(() => {
    if (hostRef.current) void youtubeManager.mount(hostRef.current);
    return () => youtubeManager.unmount();
  }, []);

  useEffect(() => youtubeManager.loadCurrent(), [loadCount]);

  // When the queue moves on, the watch page follows.
  useEffect(() => {
    if (dock?.kind === "watch" && videoId && dock.videoId !== videoId) {
      router.push(`/watch/${videoId}`);
    }
  }, [dock, videoId, router]);

  return (
    <section
      ref={frameRef}
      aria-label={t("title")}
      className={cn(
        "overflow-hidden",
        dock
          ? cn("md:rounded-2xl", dock.kind === "listen" ? "fixed z-40" : "absolute z-10")
          : "fixed right-4 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+1rem)] z-40 w-[min(22.25rem,calc(100vw-2rem))] animate-in rounded-2xl border bg-surface-elevated shadow-xl duration-200 fade-in-0 slide-in-from-bottom-4",
      )}
    >
      {/* YouTube requires players to be at least 200 by 200 pixels. */}
      <div
        ref={hostRef}
        className={cn("bg-black [&_iframe]:size-full", dock ? "h-full" : "aspect-video min-h-50 w-full")}
      />
      {!dock && <MiniControls />}
    </section>
  );
}
