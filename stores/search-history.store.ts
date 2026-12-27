import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_ENTRIES = 30;

type SearchHistoryState = {
  /** Most recent first. */
  entries: string[];
  add: (query: string) => void;
  remove: (query: string) => void;
  clear: () => void;
};

const sameQuery = (a: string, b: string) =>
  a.toLocaleLowerCase() === b.toLocaleLowerCase();

export const useSearchHistoryStore = create<SearchHistoryState>()(
  persist(
    (set) => ({
      entries: [],
      add: (query) => {
        const value = query.trim();
        if (!value) return;
        set((state) => ({
          entries: [
            value,
            ...state.entries.filter((entry) => !sameQuery(entry, value)),
          ].slice(0, MAX_ENTRIES),
        }));
      },
      remove: (query) =>
        set((state) => ({
          entries: state.entries.filter((entry) => entry !== query),
        })),
      clear: () => set({ entries: [] }),
    }),
    { name: "pi.search-history" },
  ),
);
