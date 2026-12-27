"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { SESSION_KEY } from "@/hooks/use-session";
import { errorCode } from "@/lib/api-client";
import { useNoticesStore } from "@/stores/notices.store";

function createClient() {
  const onError = (error: unknown) => {
    if (errorCode(error) !== "authExpired") return;
    useNoticesStore.getState().notify("permissionExpired");
    void client.invalidateQueries({ queryKey: SESSION_KEY });
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      // The server already retries, and each extra attempt can cost YouTube quota.
      queries: { retry: false, refetchOnWindowFocus: false },
    },
  });
  return client;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
