"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { cn } from "cn";
import { Link, usePathname } from "@/i18n/navigation";
import { bottomNavItems, isActivePath } from "@/lib/navigation";

function BottomNavItems({ pathname }: { pathname: string | null }) {
  const t = useTranslations("nav");

  return (
    <ul className="grid h-(--bottom-nav-h) grid-cols-5">
      {bottomNavItems.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(href, pathname);
        return (
          <li key={href} className="min-w-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-full flex-col items-center justify-center gap-1 text-[0.65rem] tracking-tight",
                active
                  ? "font-semibold text-primary-text"
                  : "text-muted-foreground",
              )}
            >
              <Icon className="size-5.5" />
              <span className="max-w-full truncate">{t(label)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveBottomNavItems() {
  return <BottomNavItems pathname={usePathname()} />;
}

export function BottomNav() {
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("quickLabel")}
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Suspense fallback={<BottomNavItems pathname={null} />}>
        <ActiveBottomNavItems />
      </Suspense>
    </nav>
  );
}
