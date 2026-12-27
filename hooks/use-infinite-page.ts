"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { apiGet } from "@/lib/api-client";
import type { Page } from "@/lib/api-types";

/** Pages through one of our API resources, optionally starting from a server-rendered page. */
export function useInfinitePage<T>(
  path: string,
  params: Record<string, string> = {},
  { initial, enabled = true }: { initial?: Page<T>; enabled?: boolean } = {},
) {
  const hl = useLocale();
  const query = useInfiniteQuery({
    queryKey: [path, params, hl],
    queryFn: ({ pageParam, signal }) =>
      apiGet<Page<T>>(path, { ...params, hl, pageToken: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextPageToken,
    initialData: initial && { pages: [initial], pageParams: [undefined] },
    enabled,
    staleTime: 10 * 60_000,
  });
  return { ...query, items: query.data?.pages.flatMap((page) => page.items) ?? [] };
}
