import Image from "next/image";
import { cn } from "cn";
import { formatDuration } from "@/lib/youtube/duration";

/** Sized by its width class; decorative, since the title is always next to it. */
export function TrackThumbnail({
  track,
  progress,
  eager = false,
  className,
}: {
  track: { thumbnail?: string; duration?: string };
  /** 0 to 1; draws a watched bar. */
  progress?: number;
  eager?: boolean;
  className?: string;
}) {
  const duration = formatDuration(track.duration);
  return (
    <span
      className={cn(
        "relative block aspect-video shrink-0 overflow-hidden rounded-lg bg-hover",
        className,
      )}
    >
      {track.thumbnail && (
        <Image
          src={track.thumbnail}
          alt=""
          fill
          unoptimized
          loading={eager ? "eager" : "lazy"}
          className="object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      )}
      {duration && (
        <span className="absolute right-1.5 bottom-1.5 rounded bg-black/80 px-1.5 py-0.5 font-numeric text-xs font-medium text-white tabular-nums">
          {duration}
        </span>
      )}
      {progress !== undefined && progress > 0 && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
          <span className="block h-full bg-primary" style={{ width: `${progress * 100}%` }} />
        </span>
      )}
    </span>
  );
}
