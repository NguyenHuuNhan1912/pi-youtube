import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { SidebarToggle } from "@/components/navigation/sidebar-toggle";
import { HeaderSearch } from "@/components/search/header-search";
import { Link } from "@/i18n/navigation";
import { AccountMenu } from "./account-menu";
import { NotificationsMenu } from "./notifications-menu";

export function Header() {
  const t = useTranslations("header");

  return (
    <header className="sticky top-0 z-30 flex h-(--header-h) items-center gap-2 bg-background px-2 sm:px-4 md:gap-6">
      <div className="flex shrink-0 items-center gap-1">
        <SidebarToggle />
        <Link href="/" aria-label={t("home")} className="rounded-md px-1.5 py-1">
          <Logo />
        </Link>
      </div>
      <HeaderSearch />
      <div className="flex shrink-0 items-center gap-1">
        <NotificationsMenu />
        <AccountMenu />
      </div>
    </header>
  );
}
