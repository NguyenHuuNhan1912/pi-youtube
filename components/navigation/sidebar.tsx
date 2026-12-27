import { Suspense } from "react";
import { ActiveNavList, NavList } from "./nav-list";

export function Sidebar() {
  return (
    <aside className="fixed top-(--header-h) bottom-0 left-0 z-20 hidden w-(--rail-w) overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-2 pb-6 transition-[width] duration-200 ease-out [scrollbar-width:none] md:block">
      <Suspense fallback={<NavList variant="rail" pathname={null} />}>
        <ActiveNavList variant="rail" />
      </Suspense>
    </aside>
  );
}
