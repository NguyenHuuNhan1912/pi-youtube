import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ShortsViewer } from "@/components/video/shorts-viewer";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("nav.shorts"), description: t("shorts.hint") };
}

export default function ShortsPage() {
  const t = useTranslations();
  return (
    <>
      <h1 className="sr-only">{t("nav.shorts")}</h1>
      <ShortsViewer />
    </>
  );
}
