import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { PlaylistIcon } from "@/components/icons";
import { TrackThumbnail } from "@/components/video/track-thumbnail";
import { Link } from "@/i18n/navigation";

export function PlaylistCard({
  href,
  title,
  thumbnail,
  count,
  note,
}: {
  href: string;
  title: string;
  thumbnail?: string;
  count?: number;
  note?: ReactNode;
}) {
  const t = useTranslations("playlists");
  return (
    <li className="group relative min-w-0">
      <div className="relative">
        <TrackThumbnail track={{ thumbnail }} className="rounded-xl" />
        <span className="absolute inset-y-0 right-0 flex w-1/4 flex-col items-center justify-center gap-1 rounded-r-xl bg-black/70 text-white">
          <PlaylistIcon className="size-6" />
          {count !== undefined && <span className="font-numeric text-sm font-medium">{count}</span>}
        </span>
      </div>
      <h3 className="mt-2.5 line-clamp-2 leading-snug font-semibold">
        <Link href={href} className="after:absolute after:inset-0">
          {title}
        </Link>
      </h3>
      <p className="truncate text-sm text-muted-foreground">
        {note ?? (count !== undefined && t("count", { count }))}
      </p>
    </li>
  );
}
