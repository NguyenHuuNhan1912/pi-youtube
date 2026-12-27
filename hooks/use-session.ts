"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { apiGet } from "@/lib/api-client";
import type { SessionInfo } from "@/lib/api-types";

export const SESSION_KEY = ["session"];

const neverChanges = () => () => {};

export function useSession() {
  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => apiGet<SessionInfo>("/api/auth/session", {}, signal),
    staleTime: 5 * 60_000,
  });
  // The answer can arrive while parts of the page still wait to hydrate. Those must
  // first render what the server did, or React throws their HTML away.
  const hydrated = useSyncExternalStore(neverChanges, () => true, () => false);
  const data = hydrated ? query.data : undefined;
  return {
    /** False until the session is known. */
    ready: data !== undefined,
    configured: data?.configured ?? false,
    user: data?.user ?? null,
    canRead: data?.youtube?.canRead ?? false,
    canManage: data?.youtube?.canManage ?? false,
  };
}
