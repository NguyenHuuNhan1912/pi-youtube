import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  append,
  insertNext,
  nextIndex,
  openTrack,
  type QueueState,
  removeTrack,
  reorder,
  type RepeatMode,
  toggleShuffle,
} from "@/lib/player/queue";
import type { Track } from "@/lib/track";
import { useSettingsStore } from "./settings.store";

export type PlayerStatus = "unstarted" | "buffering" | "playing" | "paused" | "ended" | "error";
export type PlayerError = "unavailable" | "embed" | "generic";

/** A place on the page the player sits in. Without one it shows as the mini player. */
export type Dock = { element: HTMLElement; kind: "watch" | "shorts" | "listen"; videoId: string };

type PlayerState = QueueState & {
  /** True while a player exists. Never persisted: a reload must not start playback. */
  active: boolean;
  dock: Dock | null;
  status: PlayerStatus;
  error: PlayerError | null;
  position: number;
  length: number;
  volume: number;
  muted: boolean;
  repeat: RepeatMode;
  /** Changes whenever the current video should be (re)loaded. */
  load: { count: number; autoplay: boolean; fromStart: boolean };
  queueOpen: boolean;

  dockAt: (dock: Dock, track: Track, context?: Track[]) => void;
  undock: (element: HTMLElement) => void;
  playAll: (tracks: Track[], options?: { startId?: string; shuffle?: boolean }) => void;
  jumpTo: (index: number) => void;
  next: (reason: "user" | "ended") => void;
  previous: () => void;
  playNext: (track: Track) => void;
  addToQueue: (tracks: Track[]) => void;
  removeFromQueue: (id: string) => void;
  setQueueOrder: (queue: Track[]) => void;
  clearQueue: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  close: () => void;
  setVolume: (volume: number, muted: boolean) => void;
  setQueueOpen: (open: boolean) => void;
  updateTrack: (track: Track) => void;
  /** For the player manager: what the real player reports. */
  report: (
    changes: Partial<Pick<PlayerState, "status" | "error" | "position" | "length">>,
  ) => void;
};

export const currentTrack = (state: QueueState): Track | undefined =>
  state.queue.at(state.index);

const REPEAT_ORDER: RepeatMode[] = ["off", "all", "one"];

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => {
      const start = (
        { queue, index, unshuffled }: QueueState,
        { autoplay = true, fromStart = false } = {},
      ) =>
        set((state) => ({
          queue,
          index,
          unshuffled,
          active: true,
          error: null,
          status: "unstarted",
          position: 0,
          length: 0,
          load: { count: state.load.count + 1, autoplay, fromStart },
        }));

      return {
        queue: [],
        index: 0,
        unshuffled: null,
        active: false,
        dock: null,
        status: "unstarted",
        error: null,
        position: 0,
        length: 0,
        volume: 100,
        muted: false,
        repeat: "off",
        load: { count: 0, autoplay: true, fromStart: false },
        queueOpen: false,

        dockAt: (dock, track, context) => {
          const state = get();
          set({ dock });
          // Coming back to what is already playing must not restart it.
          if (state.active && currentTrack(state)?.id === track.id) return;
          const base =
            context && !state.queue.some((entry) => entry.id === track.id)
              ? { queue: context, index: 0, unshuffled: null }
              : state;
          start(openTrack(base, track), { autoplay: useSettingsStore.getState().autoplay });
        },
        undock: (element) => {
          const state = get();
          if (state.dock?.element !== element) return;
          // Nothing worth keeping in the corner if playback never began.
          const started = ["playing", "paused", "buffering"].includes(state.status);
          set({ dock: null });
          // Wait a moment: the next page may dock the same player again.
          setTimeout(() => {
            const { active, dock, close } = get();
            if (!active || dock) return;
            if (!started || !useSettingsStore.getState().miniPlayer) close();
          }, 400);
        },
        playAll: (tracks, { startId, shuffle = false } = {}) => {
          if (tracks.length === 0) return;
          const index = Math.max(0, tracks.findIndex((track) => track.id === startId));
          const ordered: QueueState = { queue: tracks, index, unshuffled: null };
          if (!shuffle) return start(ordered);
          start(
            toggleShuffle({
              ...ordered,
              index: startId ? index : Math.floor(Math.random() * tracks.length),
            }),
          );
        },
        jumpTo: (index) => start({ ...get(), index }),
        next: (reason) => {
          const state = get();
          if (reason === "ended") {
            if (state.repeat === "one") return start(state, { fromStart: true });
            if (!useSettingsStore.getState().autoNext) return;
          }
          const index = nextIndex(state, state.repeat);
          if (index !== null) start({ ...state, index });
        },
        previous: () => {
          const state = get();
          // Like any music player: early on go back a track, later restart this one.
          const restart = state.position > 5 || state.index === 0;
          start({ ...state, index: restart ? state.index : state.index - 1 }, { fromStart: restart });
        },
        playNext: (track) => set((state) => insertNext(state, track)),
        addToQueue: (tracks) => set((state) => append(state, tracks)),
        removeFromQueue: (id) => {
          const state = get();
          const wasCurrent = currentTrack(state)?.id === id;
          const result = removeTrack(state, id);
          if (!wasCurrent || !state.active) return set(result);
          if (result.queue.length === 0) return state.close();
          start(result);
        },
        setQueueOrder: (queue) => set((state) => reorder(state, queue)),
        clearQueue: () =>
          set((state) => {
            const current = state.active ? currentTrack(state) : undefined;
            return { queue: current ? [current] : [], index: 0, unshuffled: null };
          }),
        toggleShuffle: () => set((state) => toggleShuffle(state)),
        cycleRepeat: () =>
          set((state) => ({
            repeat: REPEAT_ORDER[(REPEAT_ORDER.indexOf(state.repeat) + 1) % REPEAT_ORDER.length],
          })),
        close: () => set({ active: false, status: "unstarted", error: null, position: 0, length: 0 }),
        setVolume: (volume, muted) => set({ volume, muted }),
        setQueueOpen: (queueOpen) => set({ queueOpen }),
        updateTrack: (track) =>
          set((state) => ({
            queue: state.queue.map((entry) => (entry.id === track.id ? track : entry)),
          })),
        report: (changes) => set(changes),
      };
    },
    {
      name: "pi.player",
      partialize: ({ queue, index, unshuffled, volume, muted, repeat }) => ({
        queue,
        index,
        unshuffled,
        volume,
        muted,
        repeat,
      }),
    },
  ),
);
