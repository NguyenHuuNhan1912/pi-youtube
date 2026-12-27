"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { BellIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNoticesStore } from "@/stores/notices.store";

function NoticeList() {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow();
  const { notices, clear } = useNoticesStore();

  if (notices.length === 0) {
    return (
      <>
        <p className="text-sm font-semibold">{t("header.notificationsEmpty")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("header.notificationsHint")}</p>
      </>
    );
  }
  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <p className="font-semibold">{t("header.notifications")}</p>
        <Button variant="ghost" size="sm" onClick={clear}>
          {t("notices.markRead")}
        </Button>
      </div>
      <ul className="max-h-80 space-y-3 overflow-y-auto">
        {notices.map(({ id, type, name, at }) => (
          <li key={id} className="text-sm">
            <p>{t(`notices.${type}`, { name })}</p>
            <p className="text-xs text-muted-foreground">{format.relativeTime(at, now)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function NotificationsMenu() {
  const t = useTranslations("header");
  const unread = useNoticesStore((state) => state.unread);

  return (
    <Popover onOpenChange={(open) => open && useNoticesStore.getState().markRead()}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={unread > 0 ? `${t("notifications")} (${unread})` : t("notifications")}
          className="relative rounded-full"
        >
          <BellIcon />
          {unread > 0 && (
            <span aria-hidden className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-background bg-primary" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 rounded-xl">
        <NoticeList />
      </PopoverContent>
    </Popover>
  );
}
