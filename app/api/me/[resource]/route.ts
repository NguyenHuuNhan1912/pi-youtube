import type { NextRequest } from "next/server";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { requireYouTubeAccess } from "@/lib/auth/session";
import { handle, requireOwnPage, requireSameOrigin } from "@/lib/server/respond";
import {
  addToPlaylist,
  deletePlaylist,
  isLiked,
  isSubscribed,
  listLiked,
  listPlaylists,
  listPlaylistVideos,
  listSubscriptions,
  movePlaylistItem,
  postComment,
  postReply,
  removePlaylistItem,
  savePlaylist,
  setLiked,
  setSubscribed,
} from "@/lib/youtube/account";
import { YouTubeApiError } from "@/lib/youtube/errors";

const id = z.string().regex(/^[\w.-]{1,128}$/);
const pageToken = z.string().max(4096).optional();
const hl = z.enum(routing.locales);
const commentText = z.string().trim().min(1).max(10_000);

/** Pairs a schema with its handler so that `input` is typed from the schema. */
const route = <Schema extends z.ZodType>(
  schema: Schema,
  run: (accessToken: string, input: z.infer<Schema>) => Promise<unknown>,
) => (accessToken: string, input: unknown) => run(accessToken, schema.parse(input));

const playlistInput = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().max(5000),
  privacy: z.enum(["private", "unlisted", "public"]),
});

/** The signed-in user's own YouTube data. GET needs read access, the rest needs manage. */
const routes: Record<string, ReturnType<typeof route>> = {
  "GET subscriptions": route(z.object({ pageToken }), (token, input) =>
    listSubscriptions(token, input.pageToken),
  ),
  "GET subscription": route(z.object({ channelId: id }), (token, input) =>
    isSubscribed(token, input.channelId),
  ),
  "PUT subscription": route(z.object({ channelId: id, subscribed: z.boolean() }), (token, input) =>
    setSubscribed(token, input.channelId, input.subscribed),
  ),
  "GET rating": route(z.object({ videoId: id }), (token, input) => isLiked(token, input.videoId)),
  "PUT rating": route(z.object({ videoId: id, liked: z.boolean() }), (token, input) =>
    setLiked(token, input.videoId, input.liked),
  ),
  "GET liked": route(z.object({ hl, pageToken }), (token, input) =>
    listLiked(token, input.hl, input.pageToken),
  ),
  "GET playlists": route(z.object({ pageToken }), (token, input) =>
    listPlaylists(token, input.pageToken),
  ),
  "POST playlists": route(playlistInput, savePlaylist),
  "PUT playlists": route(playlistInput.extend({ id }), (token, input) =>
    savePlaylist(token, input, input.id),
  ),
  "DELETE playlists": route(z.object({ id }), (token, input) => deletePlaylist(token, input.id)),
  "GET playlist-videos": route(z.object({ playlistId: id, hl, pageToken }), (token, input) =>
    listPlaylistVideos(token, input.playlistId, input.hl, input.pageToken),
  ),
  "POST playlist-videos": route(z.object({ playlistId: id, videoId: id }), (token, input) =>
    addToPlaylist(token, input.playlistId, input.videoId),
  ),
  "PUT playlist-videos": route(
    z.object({ id, playlistId: id, videoId: id, position: z.number().int().min(0) }),
    movePlaylistItem,
  ),
  "DELETE playlist-videos": route(z.object({ id }), (token, input) =>
    removePlaylistItem(token, input.id),
  ),
  "POST comments": route(z.object({ videoId: id, text: commentText }), (token, input) =>
    postComment(token, input.videoId, input.text),
  ),
  "POST replies": route(z.object({ parentId: id, text: commentText }), (token, input) =>
    postReply(token, input.parentId, input.text),
  ),
};

async function dispatch(request: NextRequest, { params }: RouteContext<"/api/me/[resource]">) {
  const { resource } = await params;
  return handle(async () => {
    const isRead = request.method === "GET";
    if (isRead) requireOwnPage(request);
    else requireSameOrigin(request);

    const key = `${request.method} ${resource}`;
    if (!Object.hasOwn(routes, key)) throw new YouTubeApiError("notFound");
    const accessToken = await requireYouTubeAccess(isRead ? "read" : "manage");
    const input = isRead ? Object.fromEntries(request.nextUrl.searchParams) : await request.json();
    return routes[key](accessToken, input);
  });
}

export { dispatch as DELETE, dispatch as GET, dispatch as POST, dispatch as PUT };
