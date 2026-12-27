import { whenHydrated } from "@/hooks/use-hydrated";
import { resumePosition, useHistoryStore } from "@/stores/history.store";
import { useNoticesStore } from "@/stores/notices.store";
import { currentTrack, type PlayerError, usePlayerStore } from "@/stores/player.store";
import { useSettingsStore } from "@/stores/settings.store";
import { ResumeOnReturn } from "./resume-on-return";

/** The parts of the YouTube IFrame Player API used here. */
type YTPlayer = {
  loadVideoById: (video: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (video: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
};
type YTNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: (event: { data: number }) => void;
        onAutoplayBlocked: () => void;
      };
    },
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STATUS = {
  [-1]: "unstarted",
  0: "ended",
  1: "playing",
  2: "paused",
  3: "buffering",
  5: "unstarted",
} as const;

const TICK_MS = 500;
const HISTORY_EVERY_TICKS = 10;

const toError = (code: number): PlayerError =>
  code === 100 ? "unavailable" : code === 101 || code === 150 ? "embed" : "generic";

let api: Promise<YTNamespace> | undefined;

function loadApi() {
  api ??= new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      script.remove();
      api = undefined; // so that the next attempt can load it again
      reject(new Error("YouTube IFrame API failed to load"));
    };
    document.head.append(script);
  });
  return api;
}

/**
 * Owns the one YouTube player of the app. UI components change the player store
 * or call these commands; only this module touches the IFrame API.
 */
class YouTubeManager {
  private player: YTPlayer | null = null;
  private ready = false;
  private generation = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private ticks = 0;
  private resume = new ResumeOnReturn({
    isPlaying: () => ["playing", "buffering"].includes(usePlayerStore.getState().status),
    isPaused: () => usePlayerStore.getState().status === "paused",
    play: () => this.player?.playVideo(),
  });

  async mount(host: HTMLElement) {
    const generation = ++this.generation;
    let yt: YTNamespace;
    try {
      yt = await loadApi();
    } catch {
      if (generation === this.generation) {
        usePlayerStore.getState().report({ status: "error", error: "generic" });
      }
      return;
    }
    // Closed, or mounted again, while the script was loading.
    if (generation !== this.generation) return;

    const target = document.createElement("div");
    host.replaceChildren(target);
    this.player = new yt.Player(target, {
      width: "100%",
      height: "100%",
      playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: () => {
          if (generation !== this.generation) return;
          this.ready = true;
          const { volume, muted } = usePlayerStore.getState();
          this.setVolume(volume, muted);
          this.loadCurrent();
          this.resume.start();
          this.timer = setInterval(() => this.tick(), TICK_MS);
        },
        onStateChange: ({ data }) => {
          if (generation === this.generation) this.onState(data);
        },
        onError: ({ data }) => {
          if (generation === this.generation) this.onError(data);
        },
        onAutoplayBlocked: () => {
          if (generation === this.generation) usePlayerStore.getState().report({ status: "paused" });
        },
      },
    });
  }

  unmount() {
    this.generation++;
    clearInterval(this.timer);
    this.resume.stop();
    if (this.ready) this.player?.destroy();
    this.player = null;
    this.ready = false;
  }

  /** Before the player is ready this does nothing; onReady loads what is current then. */
  loadCurrent() {
    const state = usePlayerStore.getState();
    const track = currentTrack(state);
    if (!this.ready || !track) return;
    const { count, autoplay, fromStart } = state.load;

    whenHydrated(useHistoryStore, () => {
      if (!this.ready || usePlayerStore.getState().load.count !== count) return;
      const video = {
        videoId: track.id,
        startSeconds: !fromStart && useSettingsStore.getState().resume
          ? resumePosition(useHistoryStore.getState().entries, track.id)
          : 0,
      };
      if (autoplay) this.player?.loadVideoById(video);
      else this.player?.cueVideoById(video);
    });
  }

  toggle() {
    if (!this.ready) return;
    if (usePlayerStore.getState().status === "playing") this.player?.pauseVideo();
    else this.player?.playVideo();
  }

  seek(seconds: number) {
    if (!this.ready) return;
    this.player?.seekTo(seconds, true);
    usePlayerStore.getState().report({ position: seconds });
  }

  setVolume(volume: number, muted: boolean) {
    usePlayerStore.getState().setVolume(volume, muted);
    if (!this.ready) return;
    this.player?.setVolume(volume);
    if (muted) this.player?.mute();
    else this.player?.unMute();
  }

  private onState(code: number) {
    const status = STATUS[code as keyof typeof STATUS];
    if (!status) return;
    const store = usePlayerStore.getState();
    store.report({ status, ...(status === "playing" && { error: null }) });

    if (status === "playing") {
      this.player?.setPlaybackRate(useSettingsStore.getState().speed);
      this.saveProgress();
    } else if (status === "paused") {
      this.resume.onPaused();
      this.saveProgress();
    } else if (status === "ended") {
      this.saveProgress();
      store.next("ended");
    }
  }

  private onError(code: number) {
    const store = usePlayerStore.getState();
    store.report({ status: "error", error: toError(code) });
    const track = currentTrack(store);
    if (track?.title) useNoticesStore.getState().notify("playbackError", track.title);
  }

  private tick() {
    const { player } = this;
    const store = usePlayerStore.getState();
    if (!player || store.status !== "playing") return;
    store.report({ position: player.getCurrentTime(), length: player.getDuration() });

    // The viewer can also use the volume control inside YouTube's own player.
    const volume = player.getVolume();
    const muted = player.isMuted();
    if (volume !== store.volume || muted !== store.muted) store.setVolume(volume, muted);

    if (++this.ticks % HISTORY_EVERY_TICKS === 0) this.saveProgress();
  }

  private saveProgress() {
    const track = currentTrack(usePlayerStore.getState());
    if (!track || !this.player) return;
    const position = this.player.getCurrentTime();
    const length = this.player.getDuration();
    whenHydrated(useHistoryStore, () => {
      const known = useHistoryStore.getState().entries.find((entry) => entry.id === track.id);
      // Details may still be loading; do not replace a known title with a blank one.
      useHistoryStore.getState().record(track.title || !known ? track : known, position, length);
    });
  }
}

export const youtubeManager = new YouTubeManager();
