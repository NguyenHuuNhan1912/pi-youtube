"use client";

import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useSidebarStore } from "@/stores/sidebar.store";
import { ActiveNavList } from "./nav-list";

const DESKTOP_QUERY = "(min-width: 1024px)";

/** Desktop: widens or narrows the sidebar. Smaller screens: opens it as a drawer. */
export function SidebarToggle() {
  const t = useTranslations("header");
  const toggle = useSidebarStore((state) => state.toggle);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => setDrawerOpen(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={t("toggleSidebar")}
        onClick={() =>
          matchMedia(DESKTOP_QUERY).matches ? toggle() : setDrawerOpen(true)
        }
      >
        <MenuIcon />
      </Button>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 gap-2 border-r-0 data-[state=closed]:duration-200 data-[state=open]:duration-250"
        >
          <div className="flex h-(--header-h) shrink-0 items-center justify-between pr-2 pl-5">
            <SheetTitle>
              <Logo />
            </SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon-lg" aria-label={t("closeMenu")}>
                <CloseIcon />
              </Button>
            </SheetClose>
          </div>
          <SheetDescription className="sr-only">{t("menuDescription")}</SheetDescription>
          <div className="overflow-y-auto overscroll-contain px-3 pb-6">
            <Suspense fallback={null}>
              <ActiveNavList variant="drawer" onNavigate={closeDrawer} />
            </Suspense>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
