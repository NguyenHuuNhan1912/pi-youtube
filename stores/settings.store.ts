import { create } from "zustand";
import { persist } from "zustand/middleware";

export const SETTINGS_STORAGE_KEY = "pi.settings";

export const ACCENTS = ["green", "teal", "violet"] as const;
export const DENSITIES = ["comfortable", "compact"] as const;
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export type Settings = {
  accent: (typeof ACCENTS)[number];
  density: (typeof DENSITIES)[number];
  /** Start playing when a video opens. */
  autoplay: boolean;
  /** Continue with the next queue entry when one ends. */
  autoNext: boolean;
  miniPlayer: boolean;
  resume: boolean;
  speed: number;
};

type SettingsState = Settings & { update: (changes: Partial<Settings>) => void };

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      accent: "green",
      density: "comfortable",
      autoplay: true,
      autoNext: true,
      miniPlayer: true,
      resume: true,
      speed: 1,
      update: (changes) => set(changes),
    }),
    { name: SETTINGS_STORAGE_KEY },
  ),
);
