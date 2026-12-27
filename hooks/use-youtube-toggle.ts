"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { apiGet, apiSend, errorCode } from "@/lib/api-client";
import { useSession } from "./use-session";

/** An on/off fact on the user's YouTube account, updated optimistically. */
export function useYouTubeToggle(
  resource: "rating" | "subscription",
  field: "liked" | "subscribed",
  target: Record<string, string>,
) {
  const t = useTranslations("state.errors");
  const { canRead, canManage } = useSession();
  const queryClient = useQueryClient();
  const queryKey = ["me", resource, target];
  const path = `/api/me/${resource}`;

  const { data } = useQuery({
    queryKey,
    queryFn: ({ signal }) => apiGet<Record<string, boolean>>(path, target, signal),
    enabled: canRead,
    staleTime: 5 * 60_000,
  });
  const mutation = useMutation({
    mutationFn: (on: boolean) => apiSend("PUT", path, { ...target, [field]: on }),
    onMutate: (on) => queryClient.setQueryData(queryKey, { [field]: on }),
    onError: (error, on) => {
      queryClient.setQueryData(queryKey, { [field]: !on });
      toast.error(t(`${errorCode(error)}.title`));
    },
  });

  const on = data?.[field] ?? false;
  return { on, canManage, pending: mutation.isPending, toggle: () => mutation.mutate(!on) };
}
