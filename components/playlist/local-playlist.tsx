"use client";

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { EditIcon, NoResultsIcon, PlaylistIcon, TrashIcon } from "@/components/icons";
import { ReorderList } from "@/components/player/reorder-list";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { PageHeader } from "@/components/ui/field";
import { TrackRow } from "@/components/video/track-row";
import { RowsSkeleton } from "@/components/video/video-grid";
import { useRouter } from "@/i18n/navigation";
import { useHydrated } from "@/hooks/use-hydrated";
import { useLibraryStore } from "@/stores/library.store";
import { PlayButtons } from "./play-buttons";
import { PlaylistDialog } from "./playlist-dialog";

export function LocalPlaylistView() {
  const t = useTranslations();
  const router = useRouter();
  const { playlistId } = useParams<{ playlistId: string }>();
  const hydrated = useHydrated(useLibraryStore);
  const playlist = useLibraryStore((state) => state.playlists.find(({ id }) => id === playlistId));
  const { editPlaylist, toggleInPlaylist, deletePlaylist } = useLibraryStore.getState();

  if (!hydrated) return <RowsSkeleton />;
  if (!playlist) return <StateView icon={NoResultsIcon} title={t("playlists.notFound")} />;
  const { name, tracks } = playlist;

  return (
    <>
      <PageHeader
        title={name}
        hint={playlist.description || t("playlists.count", { count: tracks.length })}
        actions={
          <>
            <PlayButtons tracks={tracks} />
            <PlaylistDialog playlist={{ id: playlist.id, name, description: playlist.description }}>
              <Button variant="secondary">
                <EditIcon />
                {t("common.edit")}
              </Button>
            </PlaylistDialog>
            <ConfirmButton
              title={t("playlists.delete")}
              question={t("playlists.deleteConfirm", { name })}
              confirmLabel={t("common.delete")}
              onConfirm={() => {
                deletePlaylist(playlist.id);
                toast.success(t("playlists.deleted", { name }));
                router.replace("/playlists");
              }}
            >
              <TrashIcon />
              {t("common.delete")}
            </ConfirmButton>
          </>
        }
      />
      {tracks.length === 0 ? (
        <StateView icon={PlaylistIcon} headingLevel="h2" title={t("playlists.emptyList")}>
          {t("playlists.emptyListHint")}
        </StateView>
      ) : (
        <ReorderList
          items={tracks}
          keyOf={(track) => track.id}
          titleOf={(track) => track.title}
          onReorder={(order) => editPlaylist(playlist.id, { tracks: order })}
        >
          {(track) => (
            <TrackRow
              track={track}
              onRemove={() => {
                toggleInPlaylist(playlist.id, track);
                toast.success(t("playlists.removed", { name }));
              }}
            />
          )}
        </ReorderList>
      )}
    </>
  );
}
