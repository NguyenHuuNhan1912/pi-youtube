import { useTranslations } from "next-intl";
import { LikedList } from "@/components/library/liked-list";
import { PageHeader } from "@/components/ui/field";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("liked");

export default function Page() {
  const t = useTranslations();
  return (
    <>
      <PageHeader title={t("nav.liked")} />
      <LikedList />
    </>
  );
}
