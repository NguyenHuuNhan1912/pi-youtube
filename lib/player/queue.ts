import type { Track } from "@/lib/track";

export type RepeatMode = "off" | "all" | "one";

export type QueueState = {
  queue: Track[];
  index: number;
  /** The order before shuffling, while shuffle is on. */
  unshuffled: Track[] | null;
};

const unique = (tracks: Track[]) => [
  ...new Map(tracks.map((track) => [track.id, track])).values(),
];

/** Opens a video: jumps to it if queued, slots it into a real queue, else replaces. */
export function openTrack(state: QueueState, track: Track): QueueState {
  const existing = state.queue.findIndex((entry) => entry.id === track.id);
  if (existing >= 0) return { ...state, index: existing };
  if (state.queue.length <= 1) return { queue: [track], index: 0, unshuffled: null };
  return { ...insertNext(state, track), index: state.index + 1 };
}

/** Moves the track right after the current one, adding it if needed. */
export function insertNext(state: QueueState, track: Track): QueueState {
  const current = state.queue.at(state.index);
  if (current?.id === track.id) return state;
  const queue = state.queue.filter((entry) => entry.id !== track.id);
  const index = current ? queue.indexOf(current) : 0;
  queue.splice(current ? index + 1 : 0, 0, track);
  return { queue, index, unshuffled: state.unshuffled && unique([...state.unshuffled, track]) };
}

export function append(state: QueueState, tracks: Track[]): QueueState {
  return {
    ...state,
    queue: unique([...state.queue, ...tracks]),
    unshuffled: state.unshuffled && unique([...state.unshuffled, ...tracks]),
  };
}

export function removeTrack(state: QueueState, id: string): QueueState {
  const position = state.queue.findIndex((entry) => entry.id === id);
  if (position < 0) return state;
  const queue = state.queue.filter((entry) => entry.id !== id);
  const index = position < state.index ? state.index - 1 : state.index;
  return {
    queue,
    index: Math.max(0, Math.min(index, queue.length - 1)),
    unshuffled: state.unshuffled?.filter((entry) => entry.id !== id) ?? null,
  };
}

/** Takes the new order of the whole queue; the current track stays current. */
export function reorder(state: QueueState, queue: Track[]): QueueState {
  const currentId = state.queue.at(state.index)?.id;
  return {
    ...state,
    queue,
    index: Math.max(0, queue.findIndex((entry) => entry.id === currentId)),
  };
}

export function shuffled<T>(items: T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** On: the current track leads and the rest is mixed. Off: the old order returns. */
export function toggleShuffle(state: QueueState, random = Math.random): QueueState {
  const current = state.queue.at(state.index);
  if (state.unshuffled) {
    const queue = state.unshuffled;
    return {
      queue,
      index: Math.max(0, queue.findIndex((entry) => entry.id === current?.id)),
      unshuffled: null,
    };
  }
  if (!current) return state;
  const rest = state.queue.filter((entry) => entry.id !== current.id);
  return { queue: [current, ...shuffled(rest, random)], index: 0, unshuffled: state.queue };
}

/** Index to play after the current one, or null at the end of the queue. */
export function nextIndex({ queue, index }: QueueState, repeat: RepeatMode): number | null {
  if (index + 1 < queue.length) return index + 1;
  return repeat === "all" && queue.length > 0 ? 0 : null;
}
