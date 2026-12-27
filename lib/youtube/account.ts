import "server-only";
import type { ChannelSummary, Page, PlaylistPrivacy, PlaylistSummary } from "@/lib/api-types";
import { youtubeGet, youtubeRequest } from "./client";
import { fetchPlaylistVideos, VIDEO_PARTS, withAvatars } from "./fetchers";
import { pickThumbnail, toComment, toPlaylist } from "./mappers";
import {
  playlistListSchema,
  playlistSchema,
  ratingListSchema,
  subscriptionListSchema,
  commentSchema,
  threadSchema,
  videoListSchema,
} from "./schemas";

/** Calls made as the signed-in user. Never cached: the answers are private. */

export async function listSubscriptions(accessToken: string, pageToken?: string): Promise<Page<ChannelSummary>> {
  const page = await youtubeGet(
    "subscriptions",
    { part: "snippet", mine: "true", order: "relevance", maxResults: "50", pageToken },
    subscriptionListSchema,
    accessToken,
  );
  return {
    items: page.items.map(({ snippet }) => ({
      id: snippet.resourceId.channelId,
      title: snippet.title,
      description: "",
      avatar: pickThumbnail(snippet.thumbnails),
    })),
    nextPageToken: page.nextPageToken,
  };
}

async function findSubscription(accessToken: string, channelId: string) {
  const { items } = await youtubeGet(
    "subscriptions",
    { part: "snippet", mine: "true", forChannelId: channelId },
    subscriptionListSchema,
    accessToken,
  );
  return items.at(0)?.id;
}

export const isSubscribed = async (accessToken: string, channelId: string) => ({
  subscribed: Boolean(await findSubscription(accessToken, channelId)),
});

export async function setSubscribed(accessToken: string, channelId: string, subscribed: boolean) {
  const existing = await findSubscription(accessToken, channelId);
  if (subscribed && !existing) {
    await youtubeRequest("subscriptions", {
      method: "POST",
      params: { part: "snippet" },
      body: { snippet: { resourceId: { kind: "youtube#channel", channelId } } },
      accessToken,
    });
  } else if (!subscribed && existing) {
    await youtubeRequest("subscriptions", { method: "DELETE", params: { id: existing }, accessToken });
  }
  return { subscribed };
}

export async function isLiked(accessToken: string, videoId: string) {
  const { items } = await youtubeGet(
    "videos/getRating",
    { id: videoId },
    ratingListSchema,
    accessToken,
  );
  return { liked: items.at(0)?.rating === "like" };
}

export async function setLiked(accessToken: string, videoId: string, liked: boolean) {
  await youtubeRequest("videos/rate", {
    method: "POST",
    params: { id: videoId, rating: liked ? "like" : "none" },
    accessToken,
  });
  return { liked };
}

export async function listLiked(accessToken: string, hl: string, pageToken?: string) {
  const page = await youtubeGet(
    "videos",
    { part: VIDEO_PARTS, myRating: "like", maxResults: "24", hl, pageToken },
    videoListSchema,
    accessToken,
  );
  return { items: await withAvatars(page.items), nextPageToken: page.nextPageToken };
}

const PLAYLIST_PARTS = "snippet,contentDetails,status";

export async function listPlaylists(accessToken: string, pageToken?: string): Promise<Page<PlaylistSummary>> {
  const page = await youtubeGet(
    "playlists",
    { part: PLAYLIST_PARTS, mine: "true", maxResults: "50", pageToken },
    playlistListSchema,
    accessToken,
  );
  return { items: page.items.map(toPlaylist), nextPageToken: page.nextPageToken };
}

export const listPlaylistVideos = (
  accessToken: string,
  playlistId: string,
  hl: string,
  pageToken?: string,
) => fetchPlaylistVideos(playlistId, { hl, pageToken, accessToken });

export type PlaylistInput = { title: string; description: string; privacy: PlaylistPrivacy };

export async function savePlaylist(accessToken: string, input: PlaylistInput, id?: string) {
  const saved = await youtubeRequest("playlists", {
    method: id ? "PUT" : "POST",
    params: { part: PLAYLIST_PARTS },
    body: {
      id,
      snippet: { title: input.title, description: input.description },
      status: { privacyStatus: input.privacy },
    },
    accessToken,
  });
  return toPlaylist(playlistSchema.parse(saved));
}

export async function deletePlaylist(accessToken: string, id: string) {
  await youtubeRequest("playlists", { method: "DELETE", params: { id }, accessToken });
  return null;
}

const playlistEntry = (playlistId: string, videoId: string, position?: number) => ({
  snippet: { playlistId, position, resourceId: { kind: "youtube#video", videoId } },
});

export async function addToPlaylist(accessToken: string, playlistId: string, videoId: string) {
  await youtubeRequest("playlistItems", {
    method: "POST",
    params: { part: "snippet" },
    body: playlistEntry(playlistId, videoId),
    accessToken,
  });
  return null;
}

export async function movePlaylistItem(
  accessToken: string,
  item: { id: string; playlistId: string; videoId: string; position: number },
) {
  await youtubeRequest("playlistItems", {
    method: "PUT",
    params: { part: "snippet" },
    body: { id: item.id, ...playlistEntry(item.playlistId, item.videoId, item.position) },
    accessToken,
  });
  return null;
}

export async function removePlaylistItem(accessToken: string, id: string) {
  await youtubeRequest("playlistItems", { method: "DELETE", params: { id }, accessToken });
  return null;
}

export async function postComment(accessToken: string, videoId: string, text: string) {
  const thread = await youtubeRequest("commentThreads", {
    method: "POST",
    params: { part: "snippet" },
    body: { snippet: { videoId, topLevelComment: { snippet: { textOriginal: text } } } },
    accessToken,
  });
  return toComment(threadSchema.parse(thread).snippet.topLevelComment);
}

/** `parentId` is the top comment of the thread; YouTube has no deeper nesting. */
export async function postReply(accessToken: string, parentId: string, text: string) {
  const reply = await youtubeRequest("comments", {
    method: "POST",
    params: { part: "snippet" },
    body: { snippet: { parentId, textOriginal: text } },
    accessToken,
  });
  return toComment(commentSchema.parse(reply));
}
