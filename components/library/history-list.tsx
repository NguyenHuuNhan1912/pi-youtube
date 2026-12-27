"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { HistoryIcon, NoResultsIcon, TrashIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { inputClass } from "@/components/ui/field";
import { TrackRow } from "@/components/video/track-row";
import { RowsSkeleton } from "@/components/video/video-grid";
import { useHydrated } from "@/hooks/use-hydrated";
import { type HistoryEntry, progressOf, useHistoryStore } from "@/stores/history.store";

export function ClearHistoryButton({ disabled }: { disabled: boolean }) {
  const t = useTranslations("history");
  return (
    <ConfirmButton
      title={t("clear")}
      question={t("clearConfirm")}
      confirmLabel={t("clear")}
      disabled={disabled}
      onConfirm={() => {
        useHistoryStore.getState().clear();
        toast.success(t("cleared"));
      }}
    >
      <TrashIcon />
      {t("clear")}
    </ConfirmButton>
  );
}

export function HistoryList() {
  const t = useTranslations("history");
  const library = useTranslations("library");
  const format = useFormatter();
  const hydrated = useHydrated(useHistoryStore);
  const entries = useHistoryStore((state) => state.entries);
  const [query, setQuery] = useState("");

  if (!hydrated) return <RowsSkeleton />;
  if (entries.length === 0) {
    return (
      <StateView icon={HistoryIcon} headingLevel="h2" title={t("emptyTitle")}>
        {t("emptyBody")}
      </StateView>
    );
  }

  const needle = query.trim().toLocaleLowerCase();
  // The viewer's own days, not the server's.
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const days = Map.groupBy(
    entries.filter((entry) =>
      `${entry.title} ${entry.channelTitle}`.toLocaleLowerCase().includes(needle),
    ),
    (entry: HistoryEntry) =>
      format.dateTime(entry.watchedAt, { dateStyle: "full", timeZone }),
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("search")}
          placeholder={t("search")}
          className={`${inputClass} h-9 sm:w-72`}
        />
        <ClearHistoryButton disabled={false} />
      </div>
      {days.size === 0 && <StateView icon={NoResultsIcon} headingLevel="h2" title={library("noMatch")} />}
      {[...days].map(([day, items]) => (
        <section key={day} className="mb-8">
          <h2 className="mb-2 font-semibold first-letter:uppercase">{day}</h2>
          <ul>
            {items.map((entry) => (
              <li key={entry.id}>
                <TrackRow
                  track={entry}
                  progress={progressOf(entry)}
                  onRemove={() => useHistoryStore.getState().remove(entry.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
