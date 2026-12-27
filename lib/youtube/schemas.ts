import { z } from "zod";

const thumbnail = z.object({ url: z.string() });

const thumbnails = z
  .object({
    default: thumbnail.optional(),
    medium: thumbnail.optional(),
    high: thumbnail.optional(),
    standard: thumbnail.optional(),
    maxres: thumbnail.optional(),
  })
  .default({});

export type Thumbnails = z.infer<typeof thumbnails>;

/** YouTube sends counts as strings and leaves out the ones an owner hides. */
const count = z.coerce.number().optional();

const list = <Item extends z.ZodType>(item: Item) =>
  z.object({ nextPageToken: z.string().optional(), items: z.array(item).default([]) });

const videoItem = z.object({
  id: z.string(),
  snippet: z.object({
    title: z.string(),
    description: z.string().default(""),
    channelId: z.string(),
    channelTitle: z.string().default(""),
    publishedAt: z.string(),
    categoryId: z.string().optional(),
    tags: z.array(z.string()).default([]),
    thumbnails,
  }),
  contentDetails: z
    .object({
      duration: z.string().optional(),
      regionRestriction: z
        .object({
          allowed: z.array(z.string()).optional(),
          blocked: z.array(z.string()).optional(),
        })
        .optional(),
    })
    .optional(),
  statistics: z.object({ viewCount: count, likeCount: count, commentCount: count }).optional(),
  status: z.object({ embeddable: z.boolean().optional() }).optional(),
});
export type VideoItem = z.infer<typeof videoItem>;
export const videoListSchema = list(videoItem);

const channelItem = z.object({
  id: z.string(),
  snippet: z.object({
    title: z.string().default(""),
    description: z.string().default(""),
    publishedAt: z.string().optional(),
    thumbnails,
  }),
  statistics: z
    .object({ subscriberCount: count, videoCount: count, viewCount: count })
    .optional(),
  contentDetails: z
    .object({ relatedPlaylists: z.object({ uploads: z.string().optional() }).optional() })
    .optional(),
  brandingSettings: z
    .object({ image: z.object({ bannerExternalUrl: z.string().optional() }).optional() })
    .optional(),
});
export type ChannelItem = z.infer<typeof channelItem>;
export const channelListSchema = list(channelItem);

const playlistItem = z.object({
  id: z.string(),
  snippet: z.object({
    title: z.string(),
    description: z.string().default(""),
    channelId: z.string(),
    channelTitle: z.string().default(""),
    thumbnails,
  }),
  contentDetails: z.object({ itemCount: z.number().optional() }).optional(),
  status: z.object({ privacyStatus: z.enum(["private", "unlisted", "public"]) }).optional(),
});
export type PlaylistItem = z.infer<typeof playlistItem>;
export const playlistListSchema = list(playlistItem);
export const playlistSchema = playlistItem;

export const playlistEntriesSchema = list(
  z.object({ id: z.string(), contentDetails: z.object({ videoId: z.string() }) }),
);

export const searchListSchema = list(
  z.object({
    id: z.object({
      videoId: z.string().optional(),
      channelId: z.string().optional(),
      playlistId: z.string().optional(),
    }),
  }),
);

const comment = z.object({
  id: z.string(),
  snippet: z.object({
    authorDisplayName: z.string().default(""),
    authorProfileImageUrl: z.string().optional(),
    authorChannelId: z.object({ value: z.string() }).optional(),
    textDisplay: z.string(),
    likeCount: z.number().default(0),
    publishedAt: z.string(),
  }),
});
export type Comment = z.infer<typeof comment>;
export const commentSchema = comment;
export const commentListSchema = list(comment);
const thread = z.object({
  snippet: z.object({ topLevelComment: comment, totalReplyCount: z.number().default(0) }),
});
export const threadSchema = thread;
export const threadListSchema = list(thread);

export const subscriptionListSchema = list(
  z.object({
    id: z.string(),
    snippet: z.object({
      title: z.string(),
      resourceId: z.object({ channelId: z.string() }),
      thumbnails,
    }),
  }),
);

export const ratingListSchema = list(z.object({ videoId: z.string(), rating: z.string() }));
