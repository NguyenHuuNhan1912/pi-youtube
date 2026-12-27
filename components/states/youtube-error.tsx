import { useTranslations } from "next-intl";
import {
  type AppIcon,
  KeyIcon,
  NoResultsIcon,
  OfflineIcon,
  QuotaIcon,
  SignInIcon,
  WarningIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { YouTubeErrorCode } from "@/lib/youtube/errors";
import { RetryButton } from "./retry-button";
import { SetupGuide } from "./setup-guide";
import { StateView } from "./state-view";

const icons: Partial<Record<YouTubeErrorCode, AppIcon>> = {
  invalidKey: KeyIcon,
  forbidden: KeyIcon,
  quotaExceeded: QuotaIcon,
  notFound: NoResultsIcon,
  network: OfflineIcon,
  signInRequired: SignInIcon,
};

/** What the user can do about it depends on the error. */
function Action({ code, onRetry }: { code: YouTubeErrorCode; onRetry?: () => void }) {
  const t = useTranslations();
  switch (code) {
    case "notFound":
    case "commentsDisabled":
      return null;
    case "signInRequired":
      return (
        <Button asChild>
          <Link href="/login">{t("nav.signIn")}</Link>
        </Button>
      );
    case "youtubeNotConnected":
    case "insufficientScope":
    case "authExpired":
      return (
        <Button asChild>
          <Link href="/settings">{t("state.openSettings")}</Link>
        </Button>
      );
    default:
      return <RetryButton onRetry={onRetry} />;
  }
}

export function YouTubeError({ code, onRetry }: { code: YouTubeErrorCode; onRetry?: () => void }) {
  const t = useTranslations("state.errors");
  if (code === "configurationRequired") return <SetupGuide />;

  return (
    <StateView
      icon={icons[code] ?? WarningIcon}
      headingLevel="h2"
      title={t(`${code}.title`)}
      actions={<Action code={code} onRetry={onRetry} />}
    >
      {t(`${code}.body`)}
    </StateView>
  );
}
