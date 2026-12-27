import { z } from "zod";

/** Only filters that search.list really supports. The first value is the default. */
export const FILTER_OPTIONS = {
  type: ["any", "video", "channel", "playlist"],
  date: ["any", "today", "week", "month", "year"],
  duration: ["any", "short", "medium", "long"],
  feature: ["any", "live", "hd", "captions"],
  topic: ["any", "music"],
  sort: ["relevance", "newest", "viewCount", "rating"],
} as const;

export type FilterName = keyof typeof FILTER_OPTIONS;

export const searchFiltersSchema = z.object({
  type: z.enum(FILTER_OPTIONS.type).catch("any"),
  date: z.enum(FILTER_OPTIONS.date).catch("any"),
  duration: z.enum(FILTER_OPTIONS.duration).catch("any"),
  feature: z.enum(FILTER_OPTIONS.feature).catch("any"),
  topic: z.enum(FILTER_OPTIONS.topic).catch("any"),
  sort: z.enum(FILTER_OPTIONS.sort).catch("relevance"),
});

export type SearchFilters = z.infer<typeof searchFiltersSchema>;
