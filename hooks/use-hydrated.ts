"use client";

import { useSyncExternalStore } from "react";

type PersistedStore = {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (callback: () => void) => () => void;
  };
};

const neverChanges = () => () => {};
const notYet = () => false;

/** False on the server and until the store has read its saved state. */
export function useHydrated(store: Partial<PersistedStore>) {
  return useSyncExternalStore(
    // Stores kept in localStorage have no `persist` on the server.
    store.persist?.onFinishHydration ?? neverChanges,
    store.persist?.hasHydrated ?? notYet,
    notYet,
  );
}

/** Runs once saved state is in, so an early write cannot be lost to hydration. */
export function whenHydrated(store: PersistedStore, callback: () => void) {
  if (store.persist.hasHydrated()) {
    callback();
    return;
  }
  const stop = store.persist.onFinishHydration(() => {
    stop();
    callback();
  });
}
