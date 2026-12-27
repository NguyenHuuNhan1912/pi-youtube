"use client";

import { type InfiniteData, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { EditIcon, TrashIcon } from "@/components/icons";
import { ReorderList } from "@/components/player/reorder-list";
import { YouTubeError } from "@/components/states/youtube-error";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { PageHeader } from "@/components/ui/field";
import { LoadMore } from "@/components/video/load-more";
import { TrackRow } from "@/components/video/track-row";
import { RowsSkeleton } from "@/components/video/video-grid";
import { useRouter } from "@/i18n/navigation";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSession } from "@/hooks/use-session";
import { apiSend, errorCode } from "@/lib/api-client";
import type { Page, PlaylistSummary, VideoSummary } from "@/lib/api-types";
import { toTrack } from "@/lib/track";
import { PlayButtons } from "./play-buttons";
import { MY_PLAYLISTS_KEY, PlaylistDialog } from "./playlist-dialog";

/** A YouTube playlist. The signed-in owner can also edit, reorder and delete it. */
export function YouTubePlaylistView({ summary }: { summary: PlaylistSummary | null }) {
  const t = useTranslations();
  const errors = useTranslations("state.errors");
  const router = useRouter();
  const hl = useLocale();
  const queryClient = useQueryClient();
  const { playlistId } = useParams<{ playlistId: string }>();
  const { ready, canRead, canManage } = useSession();

  const mine = useInfinitePage<PlaylistSummary>("/api/me/playlists", {}, { enabled: canRead });
  const own = mine.items.find(({ id }) => id === playlistId);
  // Private playlists are visible only through the owner's account.
  const settled = ready && (!canRead || !mine.isPending);
  const path = own ? "/api/me/playlist-videos" : "/api/youtube/playlist-videos";
  const feed = useInfinitePage<VideoSummary>(path, { playlistId }, { enabled: settled });
  const editable = Boolean(own && canManage);

  const queryKey = [path, { playlistId }, hl];
  const edit = useMutation({
    mutationFn: ({ method, body }: { method: "PUT" | "DELETE"; body: Record<string, unknown> }) =>
      apiSend(method, "/api/me/playlist-videos", body),
    onError: (error) => {
      toast.error(errors(`${errorCode(error)}.title`));
      void queryClient.invalidateQueries({ queryKey });
    },
  });
  const setVideos = (items: VideoSummary[]) =>
    queryClient.setQueryData<InfiniteData<Page<VideoSummary>>>(queryKey, (data) => {
      const nextPageToken = data?.pages.at(-1)?.nextPageToken;
      return data && { pages: [{ items, nextPageToken }], pageParams: [undefined] };
    });

  const info = own ?? summary;
  if (settled && !info) return <YouTubeError code="notFound" />;
  const tracks = feed.items.map(toTrack);
  const keyOf = (video: VideoSummary) => video.playlistItemId ?? video.id;

  const row = (video: VideoSummary) => (
    <TrackRow
      track={toTrack(video)}
      onRemove={
        editable
          ? () => {
              setVideos(feed.items.filter((item) => item !== video));
              edit.mutate({ method: "DELETE", body: { id: video.playlistItemId } });
            }
          : undefined
      }
    />
  );

  return (
    <>
      <PageHeader
        title={info?.title ?? t("common.loading")}
        hint={info?.description || info?.channelTitle}
        actions={
          <>
            <PlayButtons tracks={tracks} />
            {editable && own && (
              <>
                <PlaylistDialog playlist={{ id: own.id, name: own.title, description: own.description, privacy: own.privacy ?? "private" }}>
                  <Button variant="secondary">
                    <EditIcon />
                    {t("common.edit")}
                  </Button>
                </PlaylistDialog>
                <ConfirmButton
                  title={t("playlists.delete")}
                  question={t("playlists.deleteConfirm", { name: own.title })}
                  confirmLabel={t("common.delete")}
                  onConfirm={() => {
                    apiSend("DELETE", "/api/me/playlists", { id: own.id })
                      .then(() => {
                        toast.success(t("playlists.deleted", { name: own.title }));
                        void queryClient.invalidateQueries({ queryKey: MY_PLAYLISTS_KEY });
                        router.replace("/playlists");
                      })
                      .catch((error: unknown) => toast.error(errors(`${errorCode(error)}.title`)));
                  }}
                >
                  <TrashIcon />
                  {t("common.delete")}
                </ConfirmButton>
              </>
            )}
          </>
        }
      />
      {feed.isPending ? (
        <RowsSkeleton />
      ) : feed.error && feed.items.length === 0 ? (
        <YouTubeError code={errorCode(feed.error)} onRetry={() => void feed.refetch()} />
      ) : editable ? (
        <ReorderList
          items={feed.items}
          keyOf={keyOf}
          titleOf={(video) => video.title}
          onReorder={setVideos}
          // One write per finished move: each costs 50 quota units.
          onDrop={(key, order) => {
            const video = feed.items.find((item) => keyOf(item) === key);
            if (!video) return;
            edit.mutate({
              method: "PUT",
              body: { id: key, playlistId, videoId: video.id, position: order.indexOf(key) },
            });
          }}
        >
          {row}
        </ReorderList>
      ) : (
        <ul>
          {feed.items.map((video) => (
            <li key={keyOf(video)}>{row(video)}</li>
          ))}
        </ul>
      )}
      {feed.hasNextPage && (
        <LoadMore pending={feed.isFetchingNextPage} onLoad={() => void feed.fetchNextPage()} />
      )}
    </>
  );
}
