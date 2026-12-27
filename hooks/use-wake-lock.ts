import { useEffect } from "react";

/** Keeps the screen on while `active`. Browsers offer this on HTTPS pages only. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const acquire = async () => {
      if (document.hidden) return;
      try {
        const granted = await navigator.wakeLock.request("screen");
        if (ended) void granted.release();
        else lock = granted;
      } catch {
        // Refused, for example in battery saver mode: the screen just turns off as usual.
      }
    };
    void acquire();
    // The browser drops the lock whenever the page is hidden.
    document.addEventListener("visibilitychange", acquire);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [active]);
}
