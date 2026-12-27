import { create } from "zustand";
import { persist } from "zustand/middleware";
import { idbStorage } from "@/lib/storage/idb";
import type { Track } from "@/lib/track";

const MAX_ENTRIES = 500;

export type HistoryEntry = Track & {
  watchedAt: number;
  /** Seconds. */
  position: number;
  length: number;
};

type HistoryState = {
  /** Most recent first; one entry per video. */
  entries: HistoryEntry[];
  record: (track: Track, position: number, length: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      entries: [],
      record: (track, position, length) =>
        set((state) => ({
          entries: [
            { ...track, position, length, watchedAt: Date.now() },
            ...state.entries.filter((entry) => entry.id !== track.id),
          ].slice(0, MAX_ENTRIES),
        })),
      remove: (id) =>
        set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    { name: "history", storage: idbStorage() },
  ),
);

/** 0 to 1. */
export const progressOf = (entry: HistoryEntry) =>
  entry.length > 0 ? Math.min(entry.position / entry.length, 1) : 0;

export const isFinished = (entry: HistoryEntry) => progressOf(entry) >= 0.95;

/** Where to pick a video up again; 0 if barely started or already finished. */
export function resumePosition(entries: HistoryEntry[], id: string) {
  const entry = entries.find((item) => item.id === id);
  return entry && entry.position > 10 && !isFinished(entry) ? Math.floor(entry.position) : 0;
}
