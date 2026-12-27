import { beforeEach, describe, expect, it, vi } from "vitest";
import { preferencesScript } from "@/lib/preferences-script";
import { isActivePath } from "@/lib/navigation";
import { bareTrack } from "@/lib/track";
import { isFinished, resumePosition, useHistoryStore } from "@/stores/history.store";
import { useLibraryStore } from "@/stores/library.store";
import { currentTrack, usePlayerStore } from "@/stores/player.store";
import { useSearchHistoryStore } from "@/stores/search-history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { useSidebarStore } from "@/stores/sidebar.store";
import { useThemeStore } from "@/stores/theme.store";

describe("search history", () => {
  beforeEach(() => useSearchHistoryStore.getState().clear());

  it("moves repeats to the front, ignoring case", () => {
    const { add } = useSearchHistoryStore.getState();
    ["lofi", "jazz", "LoFi ", "  "].forEach(add);
    expect(useSearchHistoryStore.getState().entries).toEqual(["LoFi", "jazz"]);
  });
});

describe("preferences script", () => {
  const run = (systemDark: boolean) => {
    vi.stubGlobal("matchMedia", () => ({ matches: systemDark }));
    new Function(preferencesScript)();
    return { ...document.documentElement.dataset };
  };

  it("reads what the stores persist", () => {
    useThemeStore.getState().setTheme("dark");
    useSidebarStore.setState({ collapsed: true });
    useSettingsStore.getState().update({ accent: "teal", density: "compact" });
    expect(run(false)).toEqual({
      theme: "dark",
      sidebar: "collapsed",
      accent: "teal",
      density: "compact",
    });
  });

  it("follows the system when nothing valid is stored", () => {
    localStorage.clear();
    localStorage.setItem("pi.theme", "{broken");
    expect(run(true)).toEqual({
      theme: "dark",
      sidebar: "expanded",
      accent: "green",
      density: "comfortable",
    });
    expect(run(false).theme).toBe("light");
  });
});

describe("navigation", () => {
  it("matches sections without matching siblings", () => {
    expect(isActivePath("/", "/music")).toBe(false);
    expect(isActivePath("/music", "/music/albums")).toBe(true);
    expect(isActivePath("/music", "/musical")).toBe(false);
  });
});

describe("watch history", () => {
  beforeEach(() => useHistoryStore.getState().clear());

  it("keeps one entry per video, latest first", () => {
    const { record } = useHistoryStore.getState();
    record(bareTrack("a"), 20, 100);
    record(bareTrack("b"), 5, 100);
    record(bareTrack("a"), 40, 100);
    const { entries } = useHistoryStore.getState();
    expect(entries.map(({ id, position }) => [id, position])).toEqual([["a", 40], ["b", 5]]);
    expect(resumePosition(entries, "a")).toBe(40);
    expect(resumePosition(entries, "b")).toBe(0); // barely started
  });

  it("starts finished videos from the beginning", () => {
    useHistoryStore.getState().record(bareTrack("a"), 97, 100);
    const { entries } = useHistoryStore.getState();
    expect(isFinished(entries[0])).toBe(true);
    expect(resumePosition(entries, "a")).toBe(0);
  });
});

describe("library", () => {
  it("creates, fills, edits and deletes playlists", () => {
    const library = useLibraryStore.getState();
    const id = library.createPlaylist("Mix");
    const read = () => useLibraryStore.getState().playlists.find((entry) => entry.id === id);
    library.toggleInPlaylist(id, bareTrack("a"));
    library.toggleInPlaylist(id, bareTrack("b"));
    library.toggleInPlaylist(id, bareTrack("a"));
    expect(read()?.tracks.map((track) => track.id)).toEqual(["b"]);
    library.editPlaylist(id, { name: "New" });
    expect(read()).toMatchObject({ name: "New", tracks: [{ id: "b" }] });
    library.deletePlaylist(id);
    expect(read()).toBeUndefined();
  });

  it("refreshes details without losing when a track was saved", () => {
    const library = useLibraryStore.getState();
    library.toggleSaved("favorites", bareTrack("a"));
    const { addedAt } = useLibraryStore.getState().favorites[0];
    library.refreshTracks([{ ...bareTrack("a"), title: "Fresh", fetchedAt: 5 }]);
    expect(useLibraryStore.getState().favorites[0]).toMatchObject({ title: "Fresh", fetchedAt: 5, addedAt });
  });
});

describe("player", () => {
  const dock = (videoId: string) => ({ element: document.createElement("div"), kind: "watch" as const, videoId });
  const tracks = ["a", "b", "c"].map(bareTrack);
  const loads = () => usePlayerStore.getState().load.count;
  beforeEach(() => usePlayerStore.setState({ queue: [], index: 0, active: false, dock: null, repeat: "off" }));

  it("does not reload a video that is already playing when its page opens", () => {
    usePlayerStore.getState().playAll(tracks, { startId: "b" });
    const before = loads();
    usePlayerStore.getState().dockAt(dock("b"), bareTrack("b"));
    expect(loads()).toBe(before);
    usePlayerStore.getState().dockAt(dock("c"), bareTrack("c"));
    expect(loads()).toBe(before + 1);
    expect(currentTrack(usePlayerStore.getState())?.id).toBe("c");
  });

  it("follows repeat and auto-next when a video ends", () => {
    const { playAll, next, cycleRepeat } = usePlayerStore.getState();
    playAll(tracks, { startId: "c" });
    const before = loads();
    next("ended");
    expect(loads()).toBe(before); // end of the queue
    cycleRepeat();
    next("ended");
    expect(currentTrack(usePlayerStore.getState())?.id).toBe("a");
    useSettingsStore.getState().update({ autoNext: false });
    next("ended");
    expect(currentTrack(usePlayerStore.getState())?.id).toBe("a");
    next("user");
    expect(currentTrack(usePlayerStore.getState())?.id).toBe("b");
    useSettingsStore.getState().update({ autoNext: true });
  });

  it("becomes the mini player on leaving, and closes if nothing was playing", () => {
    vi.useFakeTimers();
    const { dockAt, undock, report } = usePlayerStore.getState();
    const first = dock("a");
    usePlayerStore.getState().playAll(tracks);
    dockAt(first, bareTrack("a"));
    report({ status: "playing" });
    undock(first.element);
    usePlayerStore.getState().next("user"); // right away, before the new video starts
    vi.runAllTimers();
    expect(usePlayerStore.getState()).toMatchObject({ active: true, dock: null });

    const second = dock("c");
    dockAt(second, bareTrack("c"));
    undock(second.element);
    vi.runAllTimers();
    expect(usePlayerStore.getState().active).toBe(false);
    vi.useRealTimers();
  });
});
