"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "cn";
import { youtubeAccountEnabled } from "@/lib/features";

/** Goes straight to Google's permission screen, then back to the page it was clicked on. */
export function ConnectLink({
  access,
  children,
  className,
  "aria-label": label,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { access: "read" | "manage" }) {
  const t = useTranslations("common");
  const params = new URLSearchParams({ access, returnTo: usePathname() });
  if (!youtubeAccountEnabled) {
    return (
      <a
        {...props}
        role="link"
        aria-disabled="true"
        aria-label={label && `${label} · ${t("comingSoon")}`}
        className={cn(className, "pointer-events-none opacity-50")}
      >
        {children}
        {!label && ` · ${t("comingSoon")}`}
      </a>
    );
  }
  return (
    <a href={`/api/youtube-auth/connect?${params}`} aria-label={label} className={className} {...props}>
      {children}
    </a>
  );
}
