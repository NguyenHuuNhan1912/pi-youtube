import "server-only";
import { cacheLife } from "next/cache";
import type {
  ChannelDetails,
  CommentItem,
  Page,
  PlaylistSummary,
  SearchItem,
  Topic,
  VideoDetails,
} from "@/lib/api-types";
import { artistFromChannel, phrasesFromTitle } from "@/lib/suggestions";
import { youtubeGet } from "./client";
import { durationSeconds } from "./duration";
import { YouTubeApiError, type YouTubeErrorCode } from "./errors";
import {
  fetchChannels,
  fetchPlaylistVideos,
  fetchVideos,
  VIDEO_PARTS,
  withAvatars,
} from "./fetchers";
import { toComment, toPlaylist } from "./mappers";
import {
  commentListSchema,
  playlistListSchema,
  searchListSchema,
  threadListSchema,
  videoListSchema,
} from "./schemas";
import type { SearchFilters } from "./search-filters";

export type YouTubeResult<T> = { ok: true; data: T } | { ok: false; code: YouTubeErrorCode };

/**
 * Public YouTube data, cached and shared by all visitors.
 *
 * Failures are returned, not thrown, so they are cached briefly too: a page
 * that is out of quota must not call the API again on every request.
 */
async function capture<T>(run: () => Promise<T>): Promise<YouTubeResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    return { ok: false, code: error instanceof YouTubeApiError ? error.code : "unexpected" };
  }
}

const FAILURE = { stale: 30, revalidate: 60, expire: 300 };
const DAY_MS = 86_400_000;

type Locale = { regionCode: string; hl: string };

/**
 * Topics with a chart cost 1 quota unit. YouTube's mostPopular chart covers only
 * these since July 2025; the rest need search.list, which allows 100 calls a day.
 */
const TOPIC_CATEGORY: Record<Topic, { id: string; chart: boolean }> = {
  music: { id: "10", chart: true },
  gaming: { id: "20", chart: true },
  movies: { id: "1", chart: true },
  news: { id: "25", chart: false },
  learning: { id: "27", chart: false },
  technology: { id: "28", chart: false },
  sports: { id: "17", chart: false },
  entertainment: { id: "24", chart: false },
};

export const isChartTopic = (topic: Topic) => TOPIC_CATEGORY[topic].chart;

async function fetchChart(
  { regionCode, hl }: Locale,
  videoCategoryId?: string,
  pageToken?: string,
): Promise<Page<VideoDetails>> {
  const page = await youtubeGet(
    "videos",
    {
      part: VIDEO_PARTS,
      chart: "mostPopular",
      maxResults: "24",
      regionCode,
      hl,
      videoCategoryId,
      pageToken,
    },
    videoListSchema,
  );
  return { items: await withAvatars(page.items), nextPageToken: page.nextPageToken };
}

async function searchVideoIds(params: Record<string, string | undefined>) {
  const page = await youtubeGet(
    "search",
    { part: "snippet", type: "video", maxResults: "24", ...params },
    searchListSchema,
  );
  return {
    ids: page.items.flatMap((item) => item.id.videoId ?? []),
    nextPageToken: page.nextPageToken,
  };
}

/** Rounded to the day so that repeated requests share one cache entry upstream. */
const daysAgo = (days: number) =>
  new Date(Math.floor(Date.now() / DAY_MS - days) * DAY_MS).toISOString();

export async function getPopular(locale: Locale, pageToken?: string) {
  "use cache";
  const result = await capture(() => fetchChart(locale, undefined, pageToken));
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getTopic(topic: Topic, locale: Locale, pageToken?: string) {
  "use cache";
  const { id, chart } = TOPIC_CATEGORY[topic];
  const result = await capture(async () => {
    if (chart) return fetchChart(locale, id, pageToken);
    const { ids, nextPageToken } = await searchVideoIds({
      videoCategoryId: id,
      order: "viewCount",
      publishedAfter: daysAgo(7),
      regionCode: locale.regionCode,
      relevanceLanguage: locale.hl,
      pageToken,
    });
    return { items: await fetchVideos(ids, locale.hl), nextPageToken };
  });
  if (!result.ok) cacheLife(FAILURE);
  else if (chart) cacheLife("hours");
  else cacheLife("days");
  return result;
}

/** There is no Shorts endpoint: this is a search for short videos, trimmed to 3 minutes. */
export async function getShorts(locale: Locale, pageToken?: string) {
  "use cache";
  const result = await capture(async () => {
    const { ids, nextPageToken } = await searchVideoIds({
      q: "#shorts",
      videoDuration: "short",
      videoEmbeddable: "true",
      order: "viewCount",
      publishedAfter: daysAgo(7),
      regionCode: locale.regionCode,
      relevanceLanguage: locale.hl,
      pageToken,
    });
    const videos = await fetchVideos(ids, locale.hl);
    return {
      items: videos.filter((video) => {
        const seconds = durationSeconds(video.duration);
        return seconds > 0 && seconds <= 180;
      }),
      nextPageToken,
    };
  });
  if (result.ok) cacheLife("days");
  else cacheLife(FAILURE);
  return result;
}

const SORT = { relevance: "relevance", newest: "date", viewCount: "viewCount", rating: "rating" };
const PERIOD_DAYS = { any: 0, today: 1, week: 7, month: 30, year: 365 };

export async function searchYouTube(
  query: string,
  filters: SearchFilters,
  locale: Locale,
  pageToken?: string,
): Promise<YouTubeResult<Page<SearchItem>>> {
  "use cache";
  const result = await capture(async () => {
    // YouTube accepts these filters only when the search is limited to videos.
    const videoOnly =
      filters.duration !== "any" || filters.feature !== "any" || filters.topic !== "any";
    const type = videoOnly ? "video" : filters.type;

    const page = await youtubeGet(
      "search",
      {
        part: "snippet",
        q: query,
        type: type === "any" ? "video,channel,playlist" : type,
        maxResults: "20",
        order: SORT[filters.sort],
        publishedAfter: filters.date === "any" ? undefined : daysAgo(PERIOD_DAYS[filters.date]),
        videoDuration: filters.duration === "any" ? undefined : filters.duration,
        eventType: filters.feature === "live" ? "live" : undefined,
        videoDefinition: filters.feature === "hd" ? "high" : undefined,
        videoCaption: filters.feature === "captions" ? "closedCaption" : undefined,
        videoCategoryId: filters.topic === "music" ? TOPIC_CATEGORY.music.id : undefined,
        regionCode: locale.regionCode,
        relevanceLanguage: locale.hl,
        pageToken,
      },
      searchListSchema,
    );

    const ids = page.items.map((item) => item.id);
    const [videos, channels, playlists] = await Promise.all([
      fetchVideos(ids.flatMap((id) => id.videoId ?? []), locale.hl),
      fetchChannels(
        ids.flatMap((id) => (id.videoId || id.playlistId ? [] : (id.channelId ?? []))),
        "snippet,statistics",
      ),
      fetchPlaylists(ids.flatMap((id) => id.playlistId ?? [])),
    ]);

    // Search returns bare IDs in ranked order; put the details back in that order.
    const items = ids.flatMap((id): SearchItem[] => {
      const video = videos.find((entry) => entry.id === id.videoId);
      if (video) return [{ kind: "video", video, description: video.description.slice(0, 200) }];
      const playlist = playlists.find((entry) => entry.id === id.playlistId);
      if (playlist) return [{ kind: "playlist", playlist }];
      const channel = id.videoId || id.playlistId
        ? undefined
        : channels.find((entry) => entry.id === id.channelId);
      return channel ? [{ kind: "channel", channel }] : [];
    });
    return { items, nextPageToken: page.nextPageToken };
  });
  if (result.ok) cacheLife("days");
  else cacheLife(FAILURE);
  return result;
}

async function fetchPlaylists(ids: string[]): Promise<PlaylistSummary[]> {
  if (ids.length === 0) return [];
  const { items } = await youtubeGet(
    "playlists",
    { part: "snippet,contentDetails", id: ids.join(","), maxResults: "50" },
    playlistListSchema,
  );
  return items.map(toPlaylist);
}

function first<T>(items: T[]): T {
  if (items.length === 0) throw new YouTubeApiError("notFound");
  return items[0];
}

export async function getVideo(id: string, hl: string): Promise<YouTubeResult<VideoDetails>> {
  "use cache";
  const result = await capture(async () => first(await fetchVideos([id], hl)));
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getVideos(ids: string[], hl: string) {
  "use cache";
  const result = await capture(async () => ({ items: await fetchVideos(ids, hl) }));
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getChannel(id: string): Promise<YouTubeResult<ChannelDetails>> {
  "use cache";
  const result = await capture(async () =>
    first(await fetchChannels([id], "snippet,statistics,contentDetails,brandingSettings")),
  );
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getChannelPlaylists(channelId: string, hl: string, pageToken?: string) {
  "use cache";
  const result = await capture(async (): Promise<Page<PlaylistSummary>> => {
    const page = await youtubeGet(
      "playlists",
      { part: "snippet,contentDetails", channelId, maxResults: "24", hl, pageToken },
      playlistListSchema,
    );
    return { items: page.items.map(toPlaylist), nextPageToken: page.nextPageToken };
  });
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getPlaylist(id: string): Promise<YouTubeResult<PlaylistSummary>> {
  "use cache";
  const result = await capture(async () => first(await fetchPlaylists([id])));
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export async function getPlaylistVideos(id: string, hl: string, pageToken?: string) {
  "use cache";
  const result = await capture(() => fetchPlaylistVideos(id, { hl, pageToken }));
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

export type CommentOrder = "relevance" | "time";

export async function getComments(videoId: string, order: CommentOrder, pageToken?: string) {
  "use cache";
  const result = await capture(async (): Promise<Page<CommentItem>> => {
    const page = await youtubeGet(
      "commentThreads",
      { part: "snippet", videoId, order, textFormat: "plainText", maxResults: "20", pageToken },
      threadListSchema,
    );
    return {
      items: page.items.map(({ snippet }) =>
        toComment(snippet.topLevelComment, snippet.totalReplyCount),
      ),
      nextPageToken: page.nextPageToken,
    };
  });
  if (result.ok) cacheLife("minutes");
  else cacheLife(FAILURE);
  return result;
}

export async function getReplies(parentId: string, pageToken?: string) {
  "use cache";
  const result = await capture(async (): Promise<Page<CommentItem>> => {
    const page = await youtubeGet(
      "comments",
      { part: "snippet", parentId, textFormat: "plainText", maxResults: "20", pageToken },
      commentListSchema,
    );
    return {
      items: page.items.map((item) => toComment(item)),
      nextPageToken: page.nextPageToken,
    };
  });
  if (result.ok) cacheLife("minutes");
  else cacheLife(FAILURE);
  return result;
}

/** Latest uploads of one channel; cached per channel so followers share the cost. */
async function getUploads(channelId: string, hl: string) {
  "use cache";
  const result = await capture(async () => {
    const [channel] = await fetchChannels([channelId], "snippet,contentDetails");
    if (!channel?.uploadsPlaylistId) return [];
    const page = await fetchPlaylistVideos(channel.uploadsPlaylistId, { hl, maxResults: 8 });
    return page.items;
  });
  if (result.ok) cacheLife("hours");
  else cacheLife(FAILURE);
  return result;
}

/**
 * Song and artist names to complete what people type: titles and tags from the
 * music chart, then recent titles of the artists on it. About 100 quota units a
 * day per region, however many people search.
 */
export async function getSuggestions({ regionCode, hl }: Locale): Promise<YouTubeResult<string[]>> {
  "use cache";
  const result = await capture(async () => {
    const { items } = await youtubeGet(
      "videos",
      {
        part: "snippet",
        chart: "mostPopular",
        videoCategoryId: TOPIC_CATEGORY.music.id,
        maxResults: "50",
        regionCode,
        hl,
      },
      videoListSchema,
    );
    const chart = items.map(({ snippet }) => snippet);
    const channelIds = [...new Set(chart.map(({ channelId }) => channelId))].slice(0, 25);
    const uploads = await Promise.all(channelIds.map((id) => getUploads(id, hl)));
    const names = [
      ...chart.map(({ channelTitle }) => artistFromChannel(channelTitle)),
      ...chart.flatMap(({ title }) => phrasesFromTitle(title)),
      ...uploads.flatMap((entry) =>
        entry.ok ? entry.data.flatMap(({ title }) => phrasesFromTitle(title)) : [],
      ),
      ...chart.flatMap(({ tags }) => tags.flatMap(phrasesFromTitle)),
    ];
    return [...new Set(names)].filter(Boolean);
  });
  if (result.ok) cacheLife("days");
  else cacheLife(FAILURE);
  return result;
}

export const FEED_CHANNEL_LIMIT = 30;

/** Newest first. Fails only if every channel failed, so one bad channel is harmless. */
export async function getFeed(channelIds: string[], hl: string) {
  const results = await Promise.all(
    channelIds.slice(0, FEED_CHANNEL_LIMIT).map((id) => getUploads(id, hl)),
  );
  const failed = results.find((result) => !result.ok);
  if (failed && results.every((result) => !result.ok)) return failed;
  const items = results
    .flatMap((result) => (result.ok ? result.data : []))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  return { ok: true as const, data: { items } };
}
