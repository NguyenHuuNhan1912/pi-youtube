"use client";

import { useTranslations } from "next-intl";
import { ConnectLink } from "@/components/auth/connect-link";
import { AddIcon, PlaylistIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { YouTubeError } from "@/components/states/youtube-error";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/field";
import { LoadMore } from "@/components/video/load-more";
import { VideoGrid, VideoGridSkeleton } from "@/components/video/video-grid";
import { useHydrated } from "@/hooks/use-hydrated";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSession } from "@/hooks/use-session";
import { errorCode } from "@/lib/api-client";
import type { PlaylistSummary } from "@/lib/api-types";
import { useLibraryStore } from "@/stores/library.store";
import { PlaylistCard } from "./playlist-card";
import { PlaylistDialog } from "./playlist-dialog";

function LocalPlaylists() {
  const t = useTranslations("playlists");
  const hydrated = useHydrated(useLibraryStore);
  const playlists = useLibraryStore((state) => state.playlists);
  if (!hydrated) return <VideoGridSkeleton count={4} />;
  if (playlists.length === 0) {
    return (
      <StateView icon={PlaylistIcon} headingLevel="h2" title={t("emptyTitle")}>
        {t("emptyBody")}
      </StateView>
    );
  }
  return (
    <VideoGrid>
      {playlists.map((playlist) => (
        <PlaylistCard
          key={playlist.id}
          href={`/playlists/${playlist.id}`}
          title={playlist.name}
          thumbnail={playlist.tracks.at(0)?.thumbnail}
          count={playlist.tracks.length}
        />
      ))}
    </VideoGrid>
  );
}

function YouTubePlaylists() {
  const t = useTranslations("playlists");
  const feed = useInfinitePage<PlaylistSummary>("/api/me/playlists");
  if (feed.isPending) return <VideoGridSkeleton count={4} />;
  if (feed.error) {
    return <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />;
  }
  return (
    <>
      <VideoGrid>
        {feed.items.map((playlist) => (
          <PlaylistCard
            key={playlist.id}
            href={`/playlist/${playlist.id}`}
            title={playlist.title}
            thumbnail={playlist.thumbnail}
            count={playlist.itemCount}
            note={playlist.privacy && t(playlist.privacy)}
          />
        ))}
      </VideoGrid>
      {feed.hasNextPage && (
        <LoadMore pending={feed.isFetchingNextPage} onLoad={() => void feed.fetchNextPage()} />
      )}
    </>
  );
}

export function MyPlaylists() {
  const t = useTranslations();
  const { ready, canRead } = useSession();

  return (
    <>
      <PageHeader
        title={t("nav.playlists")}
        actions={
          <PlaylistDialog>
            <Button>
              <AddIcon />
              {t("playlists.create")}
            </Button>
          </PlaylistDialog>
        }
      />
      <section>
        <h2 className="text-lg font-semibold">{t("playlists.local")}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{t("playlists.localHint")}</p>
        <LocalPlaylists />
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-lg font-semibold">{t("playlists.youtube")}</h2>
        {canRead ? (
          <YouTubePlaylists />
        ) : (
          ready && (
            <div className="space-y-4">
              <p className="text-muted-foreground">{t("playlists.connectHint")}</p>
              <Button asChild>
                <ConnectLink access="manage">{t("account.connect")}</ConnectLink>
              </Button>
            </div>
          )
        )}
      </section>
    </>
  );
}
