import type { VideoSummary } from "@/lib/api-types";

/** What the player and every saved list keep about a video. */
export type Track = {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  thumbnail?: string;
  duration?: string;
  /** When the details came from YouTube; its policy limits how long they may be kept. */
  fetchedAt: number;
};

export const toTrack = (video: VideoSummary): Track => ({
  id: video.id,
  title: video.title,
  channelId: video.channelId,
  channelTitle: video.channelTitle,
  thumbnail: video.thumbnail,
  duration: video.duration,
  fetchedAt: Date.now(),
});

/** A video known only by its ID, until its details load. */
export const bareTrack = (id: string): Track => ({
  id,
  title: "",
  channelId: "",
  channelTitle: "",
  fetchedAt: 0,
});
