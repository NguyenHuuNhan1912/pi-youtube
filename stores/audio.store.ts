import { create } from "zustand";
import { type AudioFile, openDatabase } from "@/lib/storage/idb";

export type AudioTrack = Omit<AudioFile, "blob">;

type AudioState = {
  /** Null until the saved files have been read. */
  tracks: AudioTrack[] | null;
  currentId: string | null;
  playing: boolean;
  position: number;
  length: number;
  readTracks: () => Promise<void>;
  /** Rejects with a QuotaExceededError when the device is full. */
  addFile: (file: File) => Promise<void>;
  deleteTrack: (id: string) => Promise<void>;
  report: (
    changes: Partial<Pick<AudioState, "currentId" | "playing" | "position" | "length">>,
  ) => void;
};

/** Music files the user owns. They never leave the browser. */
export const useAudioStore = create<AudioState>()((set) => ({
  tracks: null,
  currentId: null,
  playing: false,
  position: 0,
  length: 0,
  readTracks: async () => {
    const files = await (await openDatabase()).getAll("audio");
    set({
      tracks: files
        .map(({ id, title, addedAt }) => ({ id, title, addedAt }))
        .sort((a, b) => a.addedAt - b.addedAt),
    });
  },
  addFile: async (file) => {
    const track: AudioTrack = {
      id: crypto.randomUUID(),
      title: file.name.replace(/\.[^.]+$/, ""),
      addedAt: Date.now(),
    };
    await (await openDatabase()).add("audio", { ...track, blob: file });
    set((state) => ({ tracks: [...(state.tracks ?? []), track] }));
  },
  deleteTrack: async (id) => {
    await (await openDatabase()).delete("audio", id);
    set((state) => ({ tracks: state.tracks?.filter((track) => track.id !== id) ?? null }));
  },
  report: (changes) => set(changes),
}));
