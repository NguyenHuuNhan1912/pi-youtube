import { useTranslations } from "next-intl";
import { SubscriptionFeed } from "@/components/library/subscription-feed";
import { PageHeader } from "@/components/ui/field";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("subscriptions");

export default function Page() {
  const t = useTranslations();
  return (
    <>
      <PageHeader title={t("nav.subscriptions")} hint={t("feed.latest")} />
      <SubscriptionFeed />
    </>
  );
}
