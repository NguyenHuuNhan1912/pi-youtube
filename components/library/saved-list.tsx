"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CheckIcon, ClockIcon, HeartIcon, NoResultsIcon } from "@/components/icons";
import { PlayButtons } from "@/components/playlist/play-buttons";
import { StateView } from "@/components/states/state-view";
import { inputClass, Select } from "@/components/ui/field";
import { TrackRow } from "@/components/video/track-row";
import { RowsSkeleton } from "@/components/video/video-grid";
import { useHydrated } from "@/hooks/use-hydrated";
import { type SavedList, type SavedTrack, useLibraryStore } from "@/stores/library.store";

const SORTS = {
  sortNewest: (a: SavedTrack, b: SavedTrack) => b.addedAt - a.addedAt,
  sortOldest: (a: SavedTrack, b: SavedTrack) => a.addedAt - b.addedAt,
  sortTitle: (a: SavedTrack, b: SavedTrack) => a.title.localeCompare(b.title),
};

/** Watch later or Favorites, both kept on this device. */
export function SavedListView({ list }: { list: SavedList }) {
  const t = useTranslations("library");
  const hydrated = useHydrated(useLibraryStore);
  const saved = useLibraryStore((state) => state[list]);
  const { toggleSaved, setWatched } = useLibraryStore.getState();
  const [sort, setSort] = useState<keyof typeof SORTS>("sortNewest");
  const [query, setQuery] = useState("");

  if (!hydrated) return <RowsSkeleton />;
  if (saved.length === 0) {
    return (
      <StateView icon={list === "watchLater" ? ClockIcon : HeartIcon} headingLevel="h2" title={t("emptyTitle")}>
        {t("emptyBody")}
      </StateView>
    );
  }

  const needle = query.trim().toLocaleLowerCase();
  const tracks = saved
    .filter((track) => `${track.title} ${track.channelTitle}`.toLocaleLowerCase().includes(needle))
    .sort(SORTS[sort]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PlayButtons tracks={tracks} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("search")}
          placeholder={t("search")}
          className={`${inputClass} h-9 sm:ml-auto sm:w-56`}
        />
        <Select
          aria-label={t("sort")}
          value={sort}
          onChange={(event) => setSort(event.target.value as keyof typeof SORTS)}
          className="sm:w-44"
        >
          {Object.keys(SORTS).map((key) => (
            <option key={key} value={key}>{t(key as keyof typeof SORTS)}</option>
          ))}
        </Select>
      </div>
      {tracks.length === 0 ? (
        <StateView icon={NoResultsIcon} headingLevel="h2" title={t("noMatch")} />
      ) : (
        <ul>
          {tracks.map((track) => (
            <li key={track.id}>
              <TrackRow
                track={track}
                dimmed={track.watched}
                note={track.watched && t("watched")}
                menu={
                  list === "watchLater"
                    ? [
                        {
                          icon: CheckIcon,
                          label: t(track.watched ? "markUnwatched" : "markWatched"),
                          onSelect: () => setWatched(track.id, !track.watched),
                        },
                      ]
                    : []
                }
                onRemove={() => toggleSaved(list, track)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
