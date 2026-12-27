import type {
  ChannelDetails,
  CommentItem,
  PlaylistSummary,
  VideoDetails,
} from "@/lib/api-types";
import type { ChannelItem, Comment, PlaylistItem, Thumbnails, VideoItem } from "./schemas";

export const pickThumbnail = (set: Thumbnails) =>
  (set.standard ?? set.high ?? set.medium ?? set.default)?.url;

export function toVideo(item: VideoItem, avatar?: string): VideoDetails {
  const { snippet, contentDetails, statistics, status } = item;
  return {
    id: item.id,
    title: snippet.title,
    description: snippet.description,
    channelId: snippet.channelId,
    channelTitle: snippet.channelTitle,
    channelAvatar: avatar,
    thumbnail: pickThumbnail(snippet.thumbnails),
    publishedAt: snippet.publishedAt,
    categoryId: snippet.categoryId,
    duration: contentDetails?.duration,
    viewCount: statistics?.viewCount,
    likeCount: statistics?.likeCount,
    commentCount: statistics?.commentCount,
    embeddable: status?.embeddable ?? true,
    blockedRegions: contentDetails?.regionRestriction?.blocked,
    allowedRegions: contentDetails?.regionRestriction?.allowed,
  };
}

export function toChannel(item: ChannelItem): ChannelDetails {
  const { snippet, statistics } = item;
  return {
    id: item.id,
    title: snippet.title,
    description: snippet.description,
    avatar: snippet.thumbnails.medium?.url ?? snippet.thumbnails.default?.url,
    publishedAt: snippet.publishedAt,
    subscriberCount: statistics?.subscriberCount,
    videoCount: statistics?.videoCount,
    viewCount: statistics?.viewCount,
    banner: item.brandingSettings?.image?.bannerExternalUrl,
    uploadsPlaylistId: item.contentDetails?.relatedPlaylists?.uploads,
  };
}

export function toPlaylist(item: PlaylistItem): PlaylistSummary {
  return {
    id: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    channelId: item.snippet.channelId,
    channelTitle: item.snippet.channelTitle,
    thumbnail: pickThumbnail(item.snippet.thumbnails),
    itemCount: item.contentDetails?.itemCount,
    privacy: item.status?.privacyStatus,
  };
}

export function toComment({ id, snippet }: Comment, replyCount = 0): CommentItem {
  return {
    id,
    author: snippet.authorDisplayName,
    avatar: snippet.authorProfileImageUrl,
    authorChannelId: snippet.authorChannelId?.value,
    text: snippet.textDisplay,
    likeCount: snippet.likeCount,
    publishedAt: snippet.publishedAt,
    replyCount,
  };
}
