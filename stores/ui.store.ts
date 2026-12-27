import { create } from "zustand";
import type { Track } from "@/lib/track";

type UiState = {
  /** The video being filed into playlists; null keeps the dialog closed. */
  savingTrack: Track | null;
  openSaveDialog: (track: Track) => void;
  closeSaveDialog: () => void;
};

export const useUiStore = create<UiState>()((set) => ({
  savingTrack: null,
  openSaveDialog: (savingTrack) => set({ savingTrack }),
  closeSaveDialog: () => set({ savingTrack: null }),
}));
