"use client";

import { type InfiniteData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { apiGet } from "@/lib/api-client";
import type { Page, SearchItem } from "@/lib/api-types";
import { artistFromChannel, phrasesFromTitle, suggest } from "@/lib/suggestions";
import { useHistoryStore } from "@/stores/history.store";
import { useLibraryStore } from "@/stores/library.store";
import { useSearchHistoryStore } from "@/stores/search-history.store";

/**
 * The YouTube Data API has no suggestion endpoint and allows only 100 searches a
 * day. So the music chart is loaded once, and matching happens in the browser
 * against it and what this person searched, played, saved and follows.
 */
export function useSearchSuggestions(input: string, enabled: boolean) {
  const hl = useLocale();
  const queryClient = useQueryClient();
  const { data: popular = [] } = useQuery({
    queryKey: ["suggestions", hl],
    queryFn: ({ signal }) => apiGet<string[]>("/api/youtube/suggestions", { hl }, signal),
    enabled,
    staleTime: Infinity,
  });
  const searches = useSearchHistoryStore((state) => state.entries);
  const played = useHistoryStore((state) => state.entries);
  const favorites = useLibraryStore((state) => state.favorites);
  const channels = useLibraryStore((state) => state.channels);
  if (!enabled) return [];

  // Results already on this device teach new names at no cost.
  const found = queryClient
    .getQueriesData<InfiniteData<Page<SearchItem>>>({ queryKey: ["/api/youtube/search"] })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.items) ?? [])
    .flatMap((item) => (item.kind === "video" ? [item.video] : []));

  return suggest(input, searches, [
    ...channels.map(({ title }) => artistFromChannel(title)),
    ...[...favorites, ...played, ...found].flatMap((track) => [
      artistFromChannel(track.channelTitle),
      ...phrasesFromTitle(track.title),
    ]),
    ...popular,
  ].filter(Boolean));
}
