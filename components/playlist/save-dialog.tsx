"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { AddIcon, PlaylistIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { inputClass } from "@/components/ui/field";
import { useInfinitePage } from "@/hooks/use-infinite-page";
import { useSession } from "@/hooks/use-session";
import { apiSend, errorCode } from "@/lib/api-client";
import type { PlaylistSummary } from "@/lib/api-types";
import type { Track } from "@/lib/track";
import { useLibraryStore } from "@/stores/library.store";
import { useNoticesStore } from "@/stores/notices.store";
import { useUiStore } from "@/stores/ui.store";

function YouTubePlaylists({ track }: { track: Track }) {
  const t = useTranslations("playlists");
  const errors = useTranslations("state.errors");
  const queryClient = useQueryClient();
  const { items } = useInfinitePage<PlaylistSummary>("/api/me/playlists");
  const add = useMutation({
    mutationFn: (playlist: PlaylistSummary) =>
      apiSend("POST", "/api/me/playlist-videos", { playlistId: playlist.id, videoId: track.id }),
    onSuccess: (_, playlist) => {
      toast.success(t("added", { name: playlist.title }));
      void queryClient.invalidateQueries({ queryKey: ["/api/me/playlist-videos"] });
    },
    onError: (error) => toast.error(errors(`${errorCode(error)}.title`)),
  });
  if (items.length === 0) return null;

  return (
    <div>
      <h3 className="mb-1 text-sm font-medium text-muted-foreground">{t("youtube")}</h3>
      <ul>
        {items.map((playlist) => (
          <li key={playlist.id}>
            <button
              type="button"
              disabled={add.isPending}
              onClick={() => add.mutate(playlist)}
              className="flex h-11 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-hover disabled:opacity-60"
            >
              <PlaylistIcon className="text-muted-foreground" />
              <span className="flex-1 truncate">{playlist.title}</span>
              <AddIcon className="text-primary-text" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SaveDialog() {
  const t = useTranslations("playlists");
  const common = useTranslations("common");
  const { canManage } = useSession();
  const track = useUiStore((state) => state.savingTrack);
  const playlists = useLibraryStore((state) => state.playlists);
  const [name, setName] = useState("");
  if (!track) return null;

  const { createPlaylist, toggleInPlaylist } = useLibraryStore.getState();

  return (
    <Dialog open onOpenChange={() => useUiStore.getState().closeSaveDialog()}>
      <DialogContent className="top-auto bottom-0 max-h-[80dvh] translate-y-0 overflow-y-auto rounded-t-2xl rounded-b-none sm:top-1/2 sm:bottom-auto sm:max-w-sm sm:-translate-y-1/2 sm:rounded-2xl">
        <DialogTitle>{t("addTo")}</DialogTitle>
        <DialogDescription className="line-clamp-1">{track.title}</DialogDescription>
        <div>
          <h3 className="mb-1 text-sm font-medium text-muted-foreground">{t("local")}</h3>
          <ul>
            {playlists.map((playlist) => (
              <li key={playlist.id}>
                <label className="flex h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-hover">
                  <input
                    type="checkbox"
                    className="size-4.5 accent-primary"
                    checked={playlist.tracks.some(({ id }) => id === track.id)}
                    onChange={() => toggleInPlaylist(playlist.id, track)}
                  />
                  <span className="flex-1 truncate">{playlist.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = name.trim();
              if (!value) return;
              toggleInPlaylist(createPlaylist(value), track);
              useNoticesStore.getState().notify("playlistCreated", value);
              toast.success(t("added", { name: value }));
              setName("");
            }}
          >
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={150}
              aria-label={t("create")}
              placeholder={t("create")}
              className={inputClass}
            />
            <Button type="submit" variant="secondary" disabled={!name.trim()}>
              {common("create")}
            </Button>
          </form>
        </div>
        {canManage && <YouTubePlaylists track={track} />}
      </DialogContent>
    </Dialog>
  );
}
