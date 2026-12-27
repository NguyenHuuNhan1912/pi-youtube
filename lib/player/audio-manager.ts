import { openDatabase } from "@/lib/storage/idb";
import { useAudioStore } from "@/stores/audio.store";
import { usePlayerStore } from "@/stores/player.store";

/**
 * Plays the user's own audio files with a plain audio element. Unlike YouTube
 * videos, these may keep playing in the background and use Media Session.
 */
class AudioManager {
  private element: HTMLAudioElement | null = null;
  private url: string | null = null;

  private audio() {
    if (this.element) return this.element;
    const audio = new Audio();
    const { report } = useAudioStore.getState();
    audio.addEventListener("play", () => report({ playing: true }));
    audio.addEventListener("pause", () => report({ playing: false }));
    audio.addEventListener("timeupdate", () => report({ position: audio.currentTime }));
    audio.addEventListener("durationchange", () =>
      report({ length: Number.isFinite(audio.duration) ? audio.duration : 0 }),
    );
    audio.addEventListener("ended", () => this.step(1));

    // Starting a video stops the music.
    usePlayerStore.subscribe((state, previous) => {
      if (state.status === "playing" && previous.status !== "playing") this.stop();
    });

    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => this.toggle());
      navigator.mediaSession.setActionHandler("pause", () => this.toggle());
      navigator.mediaSession.setActionHandler("nexttrack", () => this.step(1));
      navigator.mediaSession.setActionHandler("previoustrack", () => this.step(-1));
    }
    this.element = audio;
    return audio;
  }

  async play(id: string) {
    const file = await (await openDatabase()).get("audio", id);
    if (!file) return;
    usePlayerStore.getState().close();

    const audio = this.audio();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(file.blob);
    audio.src = this.url;
    useAudioStore.getState().report({ currentId: id, position: 0, length: 0 });
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: file.title, artist: "Pi YouTube" });
    }
    await audio.play();
  }

  toggle() {
    const audio = this.audio();
    if (audio.paused) void audio.play();
    else audio.pause();
  }

  /** Stops at either end of the list. */
  step(direction: 1 | -1) {
    const { tracks, currentId } = useAudioStore.getState();
    if (!tracks) return;
    const index = tracks.findIndex((track) => track.id === currentId);
    const target = tracks.at(index + direction);
    if (index >= 0 && index + direction >= 0 && target) void this.play(target.id);
  }

  seek(seconds: number) {
    this.audio().currentTime = seconds;
  }

  stop() {
    if (this.element) {
      this.element.pause();
      this.element.removeAttribute("src");
    }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    useAudioStore.getState().report({ currentId: null, playing: false, position: 0, length: 0 });
  }
}

export const audioManager = new AudioManager();
