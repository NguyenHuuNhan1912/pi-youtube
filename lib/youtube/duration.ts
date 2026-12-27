const ISO_DURATION = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/;

/** 0 for live streams (P0D), missing and malformed values. */
export function durationSeconds(iso: string | undefined): number {
  const match = iso ? ISO_DURATION.exec(iso) : null;
  if (!match) return 0;
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
}

/** 3723 -> "1:02:03" */
export function formatSeconds(total: number): string {
  const seconds = Math.max(0, Math.floor(total));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}`
    : `${minutes}:${pad(seconds % 60)}`;
}

/** "PT1H2M3S" -> "1:02:03", or null when there is no length to show. */
export function formatDuration(iso: string | undefined): string | null {
  const seconds = durationSeconds(iso);
  return seconds > 0 ? formatSeconds(seconds) : null;
}
