"use client";

import { useTranslations } from "next-intl";
import { ConnectLink } from "@/components/auth/connect-link";
import { LikeIcon } from "@/components/icons";
import { YouTubeError } from "@/components/states/youtube-error";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { VideoFeed } from "@/components/video/video-feed";
import { VideoGridSkeleton } from "@/components/video/video-grid";
import { useSession } from "@/hooks/use-session";
import { youtubeAccountEnabled } from "@/lib/features";

export function LikedList() {
  const t = useTranslations();
  const { ready, user, canRead } = useSession();
  if (!ready) return <VideoGridSkeleton />;
  if (!user && youtubeAccountEnabled) return <YouTubeError code="signInRequired" />;
  if (!canRead) {
    return (
      <StateView
        icon={LikeIcon}
        headingLevel="h2"
        title={t("account.likedConnect")}
        actions={
          <Button asChild>
            <ConnectLink access="read">{t("account.connect")}</ConnectLink>
          </Button>
        }
      />
    );
  }
  return <VideoFeed path="/api/me/liked" />;
}
