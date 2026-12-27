"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { getPathname } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import type { Track } from "@/lib/track";
import { type SavedList, useLibraryStore } from "@/stores/library.store";
import { usePlayerStore } from "@/stores/player.store";

export function useTrackActions(track: Track) {
  const t = useTranslations("actions");
  const locale = useLocale();
  const { toggleSaved, hideVideo } = useLibraryStore.getState();
  const { playNext, addToQueue } = usePlayerStore.getState();

  return {
    toggleSaved: (list: SavedList, saved: boolean) => {
      toggleSaved(list, track);
      const suffix = list === "watchLater" ? "WatchLater" : "Favorite";
      toast.success(t(saved ? `removed${suffix}` : `saved${suffix}`));
    },
    playNext: () => {
      playNext(track);
      toast.success(t("queued"));
    },
    addToQueue: () => {
      addToQueue([track]);
      toast.success(t("queued"));
    },
    hide: () => {
      hideVideo(track.id);
      toast.success(t("hidden"));
    },
    share: async () => {
      const url = window.location.origin + getPathname({ href: `/watch/${track.id}`, locale });
      if (navigator.share) {
        // Rejects when the user closes the share sheet, which is not an error.
        await navigator.share({ title: track.title, url }).catch(() => {});
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t("linkCopied"));
    },
  };
}
