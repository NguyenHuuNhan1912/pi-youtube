import "server-only";
import type { Page, VideoDetails } from "@/lib/api-types";
import { youtubeGet } from "./client";
import { toChannel, toVideo } from "./mappers";
import {
  channelListSchema,
  playlistEntriesSchema,
  type VideoItem,
  videoListSchema,
} from "./schemas";

/** Uncached building blocks, usable with the server key or a user's token. */

export const VIDEO_PARTS = "snippet,contentDetails,statistics,status";

export async function fetchChannels(ids: string[], parts = "snippet") {
  if (ids.length === 0) return [];
  const { items } = await youtubeGet(
    "channels",
    { part: parts, id: [...new Set(ids)].slice(0, 50).join(","), maxResults: "50" },
    channelListSchema,
  );
  return items.map(toChannel);
}

export async function withAvatars(items: VideoItem[]): Promise<VideoDetails[]> {
  // Avatars are decoration: a failure here must not hide the videos.
  const channels = await fetchChannels(items.map((item) => item.snippet.channelId)).catch(
    () => [],
  );
  const avatars = new Map(channels.map((channel) => [channel.id, channel.avatar]));
  return items.map((item) => toVideo(item, avatars.get(item.snippet.channelId)));
}

/** Keeps the order of `ids`; videos that are gone or private are left out. */
export async function fetchVideos(ids: string[], hl?: string, accessToken?: string) {
  if (ids.length === 0) return [];
  const { items } = await youtubeGet(
    "videos",
    { part: VIDEO_PARTS, id: ids.join(","), maxResults: "50", hl },
    videoListSchema,
    accessToken,
  );
  const videos = new Map((await withAvatars(items)).map((video) => [video.id, video]));
  return ids.flatMap((id) => videos.get(id) ?? []);
}

export async function fetchPlaylistVideos(
  playlistId: string,
  { hl, pageToken, maxResults = 24, accessToken }: {
    hl?: string;
    pageToken?: string;
    maxResults?: number;
    accessToken?: string;
  },
): Promise<Page<VideoDetails>> {
  const page = await youtubeGet(
    "playlistItems",
    { part: "contentDetails", playlistId, pageToken, maxResults: String(maxResults) },
    playlistEntriesSchema,
    accessToken,
  );
  const videos = new Map(
    (
      await fetchVideos(
        [...new Set(page.items.map((item) => item.contentDetails.videoId))],
        hl,
        accessToken,
      )
    ).map((video) => [video.id, video]),
  );
  return {
    items: page.items.flatMap((item) => {
      const video = videos.get(item.contentDetails.videoId);
      return video ? [{ ...video, playlistItemId: item.id }] : [];
    }),
    nextPageToken: page.nextPageToken,
  };
}
