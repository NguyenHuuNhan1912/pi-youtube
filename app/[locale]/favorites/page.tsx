import { useTranslations } from "next-intl";
import { SavedListView } from "@/components/library/saved-list";
import { PageHeader } from "@/components/ui/field";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("favorites");

export default function Page() {
  const t = useTranslations();
  return (
    <div className="max-w-5xl">
      <PageHeader title={t("nav.favorites")} hint={t("playlists.localHint")} />
      <SavedListView list="favorites" />
    </div>
  );
}
