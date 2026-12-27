"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { useHydrated } from "@/hooks/use-hydrated";
import { SESSION_KEY } from "@/hooks/use-session";
import { apiGet } from "@/lib/api-client";
import type { Page, SessionInfo, VideoSummary } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { useLibraryStore } from "@/stores/library.store";
import { useNoticesStore } from "@/stores/notices.store";

const REFRESH_AFTER_MS = 25 * 86_400_000;

/** YouTube lets apps keep video details for 30 days, so saved ones are renewed before that. */
export function TrackRefresher() {
  const hydrated = useHydrated(useLibraryStore);
  const hl = useLocale();

  useEffect(() => {
    if (!hydrated) return;
    const { watchLater, favorites, playlists, refreshTracks } = useLibraryStore.getState();
    const cutoff = Date.now() - REFRESH_AFTER_MS;
    const stale = [...watchLater, ...favorites, ...playlists.flatMap((entry) => entry.tracks)]
      .filter((track) => track.fetchedAt < cutoff)
      .map((track) => track.id);
    if (stale.length === 0) return;

    const controller = new AbortController();
    apiGet<Page<VideoSummary>>(
      "/api/youtube/videos",
      { ids: [...new Set(stale)].slice(0, 50).join(","), hl },
      controller.signal,
    )
      .then((page) => refreshTracks(page.items.map(toTrack)))
      .catch(() => {}); // tried again on the next visit
    return () => controller.abort();
  }, [hydrated, hl]);

  return null;
}

/** Announces a finished sign-in or connection, then cleans the marker from the URL. */
export function AuthResult() {
  const result = useSearchParams().get("auth");
  const t = useTranslations("notices");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (result !== "signedIn" && result !== "youtubeConnected") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("auth");
    window.history.replaceState(null, "", url);

    void queryClient
      .fetchQuery({
        queryKey: SESSION_KEY,
        queryFn: () => apiGet<SessionInfo>("/api/auth/session"),
        staleTime: 0,
      })
      .then(({ user, youtube }) => {
        // The marker alone proves nothing; anyone can type it into a URL.
        if (!user || (result === "youtubeConnected" && !youtube)) return;
        useNoticesStore.getState().notify(result, user.name);
        toast.success(t(result, { name: user.name }));
      })
      .catch(() => {});
  }, [result, t, queryClient]);

  return null;
}
