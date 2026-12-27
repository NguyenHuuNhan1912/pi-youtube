import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ChannelSummary } from "@/lib/api-types";
import { idbStorage } from "@/lib/storage/idb";
import type { Track } from "@/lib/track";

export type SavedTrack = Track & { addedAt: number; watched?: boolean };
export type SavedList = "watchLater" | "favorites";
export type FollowedChannel = Pick<ChannelSummary, "id" | "title" | "avatar">;

export type LocalPlaylist = {
  id: string;
  name: string;
  description: string;
  tracks: Track[];
  updatedAt: number;
};

type LibraryState = {
  watchLater: SavedTrack[];
  favorites: SavedTrack[];
  playlists: LocalPlaylist[];
  channels: FollowedChannel[];
  hiddenVideos: string[];

  toggleSaved: (list: SavedList, track: Track) => void;
  setWatched: (id: string, watched: boolean) => void;
  createPlaylist: (name: string, description?: string) => string;
  editPlaylist: (id: string, changes: Partial<Pick<LocalPlaylist, "name" | "description" | "tracks">>) => void;
  deletePlaylist: (id: string) => void;
  toggleInPlaylist: (id: string, track: Track) => void;
  toggleChannel: (channel: FollowedChannel) => void;
  hideVideo: (id: string) => void;
  /** Applies fresh YouTube details wherever a video is saved. */
  refreshTracks: (tracks: Track[]) => void;
};

/** Adds the track, or removes it if it is already there. */
const toggle = <T extends { id: string }>(items: T[], item: T) =>
  items.some((entry) => entry.id === item.id)
    ? items.filter((entry) => entry.id !== item.id)
    : [item, ...items];

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      watchLater: [],
      favorites: [],
      playlists: [],
      channels: [],
      hiddenVideos: [],

      toggleSaved: (list, track) =>
        set((state) => ({
          [list]: toggle<SavedTrack>(state[list], { ...track, addedAt: Date.now() }),
        })),
      setWatched: (id, watched) =>
        set((state) => ({
          watchLater: state.watchLater.map((entry) =>
            entry.id === id ? { ...entry, watched } : entry,
          ),
        })),
      createPlaylist: (name, description = "") => {
        const id = crypto.randomUUID();
        set((state) => ({
          playlists: [
            { id, name, description, tracks: [], updatedAt: Date.now() },
            ...state.playlists,
          ],
        }));
        return id;
      },
      editPlaylist: (id, changes) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === id ? { ...playlist, ...changes, updatedAt: Date.now() } : playlist,
          ),
        })),
      deletePlaylist: (id) =>
        set((state) => ({ playlists: state.playlists.filter((entry) => entry.id !== id) })),
      toggleInPlaylist: (id, track) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) => {
            if (playlist.id !== id) return playlist;
            const present = playlist.tracks.some((entry) => entry.id === track.id);
            return {
              ...playlist,
              updatedAt: Date.now(),
              tracks: present
                ? playlist.tracks.filter((entry) => entry.id !== track.id)
                : [...playlist.tracks, track],
            };
          }),
        })),
      toggleChannel: ({ id, title, avatar }) =>
        set((state) => ({ channels: toggle(state.channels, { id, title, avatar }) })),
      hideVideo: (id) =>
        set((state) => ({ hiddenVideos: [...new Set([id, ...state.hiddenVideos])].slice(0, 1000) })),
      refreshTracks: (tracks) => {
        const fresh = new Map(tracks.map((track) => [track.id, track]));
        const update = <T extends Track>(items: T[]) =>
          items.map((item) => ({ ...item, ...fresh.get(item.id) }));
        set((state) => ({
          watchLater: update(state.watchLater),
          favorites: update(state.favorites),
          playlists: state.playlists.map((playlist) => ({
            ...playlist,
            tracks: update(playlist.tracks),
          })),
        }));
      },
    }),
    { name: "library", storage: idbStorage() },
  ),
);
