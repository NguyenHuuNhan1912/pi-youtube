"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { TrashIcon } from "@/components/icons";
import { ClearHistoryButton } from "@/components/library/history-list";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { useHydrated } from "@/hooks/use-hydrated";
import { openDatabase } from "@/lib/storage/idb";
import { useHistoryStore } from "@/stores/history.store";
import { useSearchHistoryStore } from "@/stores/search-history.store";

function Row({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0">
      <div>
        <p className="font-medium">{title}</p>
        <p className="max-w-md text-sm text-muted-foreground">{detail}</p>
      </div>
      {children}
    </div>
  );
}

async function deleteEverything() {
  const db = await openDatabase();
  await Promise.all([db.clear("state"), db.clear("audio")]);
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("pi.")) localStorage.removeItem(key);
  }
  // Start over from empty stores instead of resetting each one.
  window.location.reload();
}

export function PrivacySetting() {
  const t = useTranslations("settings");
  useHydrated(useHistoryStore);
  const watched = useHistoryStore((state) => state.entries.length);
  const searches = useSearchHistoryStore((state) => state.entries.length);

  return (
    <div className="divide-y">
      <Row title={t("watchHistory")} detail={t("watchHistoryCount", { count: watched })}>
        <ClearHistoryButton disabled={watched === 0} />
      </Row>
      <Row title={t("searchHistory")} detail={t("searchHistoryCount", { count: searches })}>
        <Button
          variant="secondary"
          disabled={searches === 0}
          onClick={() => {
            useSearchHistoryStore.getState().clear();
            toast.success(t("searchHistoryCleared"));
          }}
        >
          <TrashIcon />
          {t("clearSearchHistory")}
        </Button>
      </Row>
      <Row title={t("localData")} detail={t("localDataHint")}>
        <ConfirmButton
          title={t("clearAll")}
          question={t("clearAllConfirm")}
          confirmLabel={t("clearAll")}
          onConfirm={() => void deleteEverything()}
        >
          <TrashIcon />
          {t("clearAll")}
        </ConfirmButton>
      </Row>
    </div>
  );
}
