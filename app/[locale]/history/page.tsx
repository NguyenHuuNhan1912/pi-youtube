import { useTranslations } from "next-intl";
import { HistoryList } from "@/components/library/history-list";
import { PageHeader } from "@/components/ui/field";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("history");

export default function Page() {
  const t = useTranslations();
  return (
    <div className="max-w-5xl">
      <PageHeader title={t("nav.history")} hint={t("history.hint")} />
      <HistoryList />
    </div>
  );
}
