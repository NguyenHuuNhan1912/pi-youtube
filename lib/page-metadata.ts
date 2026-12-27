import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { NavLabel } from "@/lib/navigation";

/** Pages that show only the visitor's own data have nothing to index. */
export const personalPage = (label: NavLabel) => async (): Promise<Metadata> => {
  const t = await getTranslations("nav");
  return { title: t(label), robots: { index: false } };
};
