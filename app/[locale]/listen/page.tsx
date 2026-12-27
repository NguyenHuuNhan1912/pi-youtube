import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ListeningScreen } from "@/components/player/listening-screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("player");
  return { title: t("listen"), robots: { index: false } };
}

export default function ListenPage() {
  return <ListeningScreen />;
}
