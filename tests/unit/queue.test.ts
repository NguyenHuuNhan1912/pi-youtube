import { describe, expect, it } from "vitest";
import {
  append,
  insertNext,
  nextIndex,
  openTrack,
  type QueueState,
  removeTrack,
  reorder,
  toggleShuffle,
} from "@/lib/player/queue";
import { bareTrack } from "@/lib/track";

const queue = (ids: string, index = 0): QueueState => ({
  queue: [...ids].map(bareTrack),
  index,
  unshuffled: null,
});
const show = ({ queue: tracks, index }: QueueState) =>
  tracks.map(({ id }, i) => (i === index ? `[${id}]` : id)).join("");

describe("queue", () => {
  it("opens a video without losing a real queue", () => {
    expect(show(openTrack(queue("abc"), bareTrack("c")))).toBe("ab[c]");
    expect(show(openTrack(queue("abc"), bareTrack("x")))).toBe("a[x]bc");
    expect(show(openTrack(queue("a"), bareTrack("x")))).toBe("[x]");
  });

  it("plays next, moving a queued track instead of repeating it", () => {
    expect(show(insertNext(queue("abc", 1), bareTrack("a")))).toBe("[b]ac");
    expect(show(insertNext(queue("abc"), bareTrack("a")))).toBe("[a]bc");
    expect(show(insertNext(queue(""), bareTrack("a")))).toBe("[a]");
  });

  it("ignores duplicates when appending", () => {
    expect(show(append(queue("ab"), [bareTrack("a"), bareTrack("c")]))).toBe("[a]bc");
  });

  it("keeps the current track when others are removed or moved", () => {
    expect(show(removeTrack(queue("abc", 2), "a"))).toBe("b[c]");
    expect(show(removeTrack(queue("abc", 2), "c"))).toBe("a[b]");
    expect(show(reorder(queue("abc", 1), [..."cab"].map(bareTrack)))).toBe("ca[b]");
  });

  it("restores the original order after shuffling", () => {
    const on = toggleShuffle(queue("abcd", 2), () => 0);
    expect(on.queue[0].id).toBe("c");
    expect(on.queue.map(({ id }) => id).sort().join("")).toBe("abcd");
    expect(show(toggleShuffle(on))).toBe("ab[c]d");
  });

  it("stops at the end unless repeating", () => {
    expect(nextIndex(queue("ab"), "off")).toBe(1);
    expect(nextIndex(queue("ab", 1), "off")).toBeNull();
    expect(nextIndex(queue("ab", 1), "all")).toBe(0);
  });
});
