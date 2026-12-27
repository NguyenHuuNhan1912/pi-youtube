import type { NextRequest } from "next/server";
import { z } from "zod";
import { localeRegions, routing } from "@/i18n/routing";
import { TOPICS } from "@/lib/api-types";
import { handle, requireOwnPage, unwrap } from "@/lib/server/respond";
import {
  FEED_CHANNEL_LIMIT,
  getChannelPlaylists,
  getComments,
  getFeed,
  getPlaylistVideos,
  getPopular,
  getReplies,
  getShorts,
  getSuggestions,
  getTopic,
  getVideos,
  searchYouTube,
} from "@/lib/youtube/api";
import { YouTubeApiError } from "@/lib/youtube/errors";
import { searchFiltersSchema } from "@/lib/youtube/search-filters";

const id = z.string().regex(/^[\w.-]{1,128}$/);
const idList = (max: number) =>
  z.string().transform((value) => value.split(",")).pipe(z.array(id).min(1).max(max));
const common = z.object({
  hl: z.enum(routing.locales),
  pageToken: z.string().max(4096).optional(),
});

type Input = {
  hl: string;
  pageToken?: string;
  locale: { hl: string; regionCode: string };
  query: Record<string, string>;
};

/** Public, read-only YouTube data for the browser. */
const resources: Record<string, (input: Input) => Promise<unknown>> = {
  popular: async ({ locale, pageToken }) => unwrap(await getPopular(locale, pageToken)),
  topic: async ({ locale, pageToken, query }) =>
    unwrap(await getTopic(z.enum(TOPICS).parse(query.topic), locale, pageToken)),
  shorts: async ({ locale, pageToken }) => unwrap(await getShorts(locale, pageToken)),
  suggestions: async ({ locale }) => unwrap(await getSuggestions(locale)),
  search: async ({ locale, pageToken, query }) =>
    unwrap(
      await searchYouTube(
        z.string().trim().min(1).max(200).parse(query.q),
        searchFiltersSchema.parse(query),
        locale,
        pageToken,
      ),
    ),
  videos: async ({ hl, query }) => unwrap(await getVideos(idList(50).parse(query.ids), hl)),
  "playlist-videos": async ({ hl, pageToken, query }) =>
    unwrap(await getPlaylistVideos(id.parse(query.playlistId), hl, pageToken)),
  "channel-playlists": async ({ hl, pageToken, query }) =>
    unwrap(await getChannelPlaylists(id.parse(query.channelId), hl, pageToken)),
  comments: async ({ pageToken, query }) =>
    unwrap(
      await getComments(
        id.parse(query.videoId),
        z.enum(["relevance", "time"]).parse(query.order),
        pageToken,
      ),
    ),
  replies: async ({ pageToken, query }) =>
    unwrap(await getReplies(id.parse(query.parentId), pageToken)),
  feed: async ({ hl, query }) =>
    unwrap(await getFeed(idList(FEED_CHANNEL_LIMIT).parse(query.channelIds), hl)),
};

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/youtube/[resource]">,
) {
  const { resource } = await params;
  return handle(async () => {
    requireOwnPage(request);
    if (!Object.hasOwn(resources, resource)) throw new YouTubeApiError("notFound");
    const query = Object.fromEntries(request.nextUrl.searchParams);
    const { hl, pageToken } = common.parse(query);
    return resources[resource]({
      hl,
      pageToken,
      locale: { hl, regionCode: localeRegions[hl] },
      query,
    });
  });
}
