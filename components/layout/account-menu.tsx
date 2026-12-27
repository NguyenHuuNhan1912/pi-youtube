"use client";

import { useTranslations } from "next-intl";
import { useAccountAction } from "@/components/auth/account-settings";
import {
  HistoryIcon,
  PlaylistIcon,
  SettingsIcon,
  SignInIcon,
  SignOutIcon,
  UserIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChannelAvatar } from "@/components/video/channel-avatar";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/use-session";
import { type Theme, THEMES, useThemeStore } from "@/stores/theme.store";

export function AccountMenu() {
  const t = useTranslations();
  const { user } = useSession();
  const signOut = useAccountAction("/api/auth/logout");
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  const links = [
    { href: "/playlists", icon: PlaylistIcon, label: t("nav.playlists") },
    { href: "/history", icon: HistoryIcon, label: t("nav.history") },
    { href: "/settings", icon: SettingsIcon, label: t("settings.title") },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={t("header.account")} className="rounded-full">
          {user?.picture ? (
            <ChannelAvatar src={user.picture} className="size-8" />
          ) : (
            <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-primary-soft-foreground">
              <UserIcon />
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-xl p-1.5">
        <DropdownMenuLabel>
          {user?.name ?? t("header.guest")}
          <span className="block truncate pt-0.5 text-xs font-normal text-muted-foreground">
            {user?.email ?? t("header.guestHint")}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!user && (
          <DropdownMenuItem asChild>
            <Link href="/login">
              <SignInIcon />
              {t("nav.signIn")}
            </Link>
          </DropdownMenuItem>
        )}
        {links.map(({ href, icon: Icon, label }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>
              <Icon />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
        {user && (
          <DropdownMenuItem onSelect={() => signOut.mutate()}>
            <SignOutIcon />
            {t("account.signOut")}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          {t("settings.theme")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {THEMES.map((value) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {t(`settings.themes.${value}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
