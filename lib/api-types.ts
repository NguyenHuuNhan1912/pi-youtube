/** Shapes shared by the server and the browser. */

export type SessionInfo = {
  configured: boolean;
  user: { id: string; name: string; email?: string; picture?: string } | null;
  youtube: { canRead: boolean; canManage: boolean } | null;
};

export type VideoSummary = {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  channelAvatar?: string;
  thumbnail?: string;
  publishedAt?: string;
  duration?: string;
  viewCount?: number;
  /** Position inside a YouTube playlist, needed to remove or move the entry. */
  playlistItemId?: string;
};

export type VideoDetails = VideoSummary & {
  description: string;
  categoryId?: string;
  likeCount?: number;
  commentCount?: number;
  embeddable: boolean;
  blockedRegions?: string[];
  allowedRegions?: string[];
};

export type ChannelSummary = {
  id: string;
  title: string;
  description: string;
  avatar?: string;
  subscriberCount?: number;
  videoCount?: number;
};

export type ChannelDetails = ChannelSummary & {
  banner?: string;
  publishedAt?: string;
  viewCount?: number;
  uploadsPlaylistId?: string;
};

export type PlaylistPrivacy = "private" | "unlisted" | "public";

export type PlaylistSummary = {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  thumbnail?: string;
  itemCount?: number;
  privacy?: PlaylistPrivacy;
};

export type SearchItem =
  | { kind: "video"; video: VideoSummary; description: string }
  | { kind: "channel"; channel: ChannelSummary }
  | { kind: "playlist"; playlist: PlaylistSummary };

export type CommentItem = {
  id: string;
  author: string;
  avatar?: string;
  authorChannelId?: string;
  text: string;
  likeCount: number;
  publishedAt: string;
  replyCount: number;
};

export type Page<T> = { items: T[]; nextPageToken?: string };

export const TOPICS = [
  "gaming",
  "music",
  "movies",
  "news",
  "learning",
  "technology",
  "sports",
  "entertainment",
] as const;
export type Topic = (typeof TOPICS)[number];
