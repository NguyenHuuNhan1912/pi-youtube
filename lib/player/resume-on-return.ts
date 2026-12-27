/** A pause this soon after hiding comes from the browser or YouTube; a later one from the listener. */
const HIDING_MS = 5_000;
/** News of a pause can come slightly before or after the page learns that it was hidden or shown. */
const SETTLE_MS = 500;

/**
 * Phones pause YouTube's player when the page is hidden (screen off, another app).
 * This plays on from the same spot once the listener is back on the page.
 */
export class ResumeOnReturn {
  private wasPlaying = false;
  private hiddenAt = 0;
  private pausedAt = -Infinity;

  constructor(
    private readonly player: { isPlaying: () => boolean; isPaused: () => boolean; play: () => void },
  ) {}

  start() {
    // Computers do not pause hidden pages.
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  stop() {
    this.wasPlaying = false;
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
  }

  onPaused() {
    this.pausedAt = performance.now();
    if (document.hidden && this.pausedAt - this.hiddenAt > HIDING_MS) this.wasPlaying = false;
  }

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.hiddenAt = performance.now();
      this.wasPlaying =
        this.player.isPlaying() ||
        (this.player.isPaused() && this.hiddenAt - this.pausedAt < SETTLE_MS);
      return;
    }
    setTimeout(() => {
      if (document.hidden) return;
      if (this.wasPlaying && this.player.isPaused()) this.player.play();
      this.wasPlaying = false;
    }, SETTLE_MS);
  };
}
