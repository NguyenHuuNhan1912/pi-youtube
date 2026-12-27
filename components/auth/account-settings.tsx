"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { CheckIcon, SignOutIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/use-session";
import { apiSend, errorCode } from "@/lib/api-client";
import { youtubeAccountEnabled } from "@/lib/features";
import { useNoticesStore } from "@/stores/notices.store";
import { AuthError } from "./auth-error";
import { ConnectLink } from "./connect-link";

/** Signing out or disconnecting drops everything that was read from the account. */
export function useAccountAction(path: "/api/auth/logout" | "/api/youtube-auth/disconnect") {
  const queryClient = useQueryClient();
  const errors = useTranslations("state.errors");
  return useMutation({
    mutationFn: () => apiSend("POST", path),
    onSuccess: async () => {
      await queryClient.resetQueries({
        predicate: ({ queryKey: [head] }) =>
          head === "session" || head === "me" || String(head).startsWith("/api/me/"),
      });
      if (path === "/api/youtube-auth/disconnect") {
        useNoticesStore.getState().notify("youtubeDisconnected");
      }
    },
    onError: (error) => toast.error(errors(`${errorCode(error)}.title`)),
  });
}

function Row({ title, status, avatar, actions, children }: { title: string; status: ReactNode; avatar?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="py-4 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {avatar}
          <div className="min-w-0">
            <p className="font-medium">{title}</p>
            <p className="truncate text-sm text-muted-foreground">{status}</p>
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function AccountSettings() {
  const t = useTranslations("account");
  const nav = useTranslations("nav");
  const { ready, user, canRead, canManage } = useSession();
  const signOut = useAccountAction("/api/auth/logout");
  const disconnect = useAccountAction("/api/youtube-auth/disconnect");
  const error = useSearchParams().get("error");
  if (!ready) return <div className="h-32" />;

  return (
    <div>
      <AuthError code={error} />
      <Row
        title={t("google")}
        avatar={<ChannelAvatar src={user?.picture} className="size-10" />}
        status={user ? `${user.name}${user.email ? ` · ${user.email}` : ""}` : t("notSignedIn")}
        actions={
          user ? (
            <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
              <SignOutIcon />
              {t("signOut")}
            </Button>
          ) : (
            <Button asChild>
              <Link href="/login?returnTo=/settings">{nav("signIn")}</Link>
            </Button>
          )
        }
      />
      <Row
        title={t("youtube")}
        status={
          canRead ? (
            <span className="flex items-center gap-1">
              <CheckIcon className="size-4 text-primary-text" />
              {t(canManage ? "permissionManage" : "permissionRead")}
            </span>
          ) : (
            t(user || !youtubeAccountEnabled ? "notConnected" : "signInFirst")
          )
        }
        actions={
          (user || !youtubeAccountEnabled) && (
            <>
              {youtubeAccountEnabled && !canManage && (
                <Button asChild variant={canRead ? "default" : "secondary"}>
                  <ConnectLink access="manage">{t("allowManage")}</ConnectLink>
                </Button>
              )}
              <Button asChild variant={canRead ? "secondary" : "default"}>
                <ConnectLink access={canManage ? "manage" : "read"}>
                  {t(canRead ? "reconnect" : "connect")}
                </ConnectLink>
              </Button>
              {canRead && (
                <Button variant="secondary" disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>
                  {t("disconnect")}
                </Button>
              )}
            </>
          )
        }
      >
        {youtubeAccountEnabled && user && !canManage && (
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">
            {!canRead && <>{t("connectHint")} </>}
            {t("manageHint")}
          </p>
        )}
      </Row>
    </div>
  );
}
