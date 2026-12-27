import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import { createJSONStorage, type StateStorage } from "zustand/middleware";

export type AudioFile = {
  id: string;
  title: string;
  addedAt: number;
  blob: Blob;
};

interface PiDatabase extends DBSchema {
  state: { key: string; value: string };
  audio: { key: string; value: AudioFile };
}

let database: Promise<IDBPDatabase<PiDatabase>> | undefined;

export function openDatabase() {
  database ??= openDB<PiDatabase>("pi-youtube", 1, {
    upgrade(db) {
      db.createObjectStore("state");
      db.createObjectStore("audio", { keyPath: "id" });
    },
  });
  return database;
}

const isBrowser = () => typeof indexedDB !== "undefined";

const storage: StateStorage = {
  getItem: async (name) =>
    isBrowser() ? ((await (await openDatabase()).get("state", name)) ?? null) : null,
  setItem: async (name, value) => {
    if (isBrowser()) await (await openDatabase()).put("state", value, name);
  },
  removeItem: async (name) => {
    if (isBrowser()) await (await openDatabase()).delete("state", name);
  },
};

/** For stores that can outgrow localStorage. They hydrate asynchronously. */
export const idbStorage = <T>() => createJSONStorage<T>(() => storage);
