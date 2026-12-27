"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { cn } from "cn";
import { BackIcon, SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SearchBox } from "./search-box";

function UrlSearchBox({ onDone }: { onDone: () => void }) {
  const query = useSearchParams().get("q") ?? "";
  // Remount when the URL's query changes so the box always reflects it.
  return <SearchBox key={query} initialQuery={query} onDone={onDone} />;
}

/** Inline from md up; on phones a button swaps the header for a full-width box. */
export function HeaderSearch() {
  const t = useTranslations("search");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="flex min-w-0 flex-1 justify-end md:justify-center">
      <Button
        variant="ghost"
        size="icon-lg"
        className="md:hidden"
        aria-label={t("open")}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <SearchIcon />
      </Button>
      <div
        className={cn(
          "items-center justify-center gap-1 md:static md:flex md:w-full md:p-0",
          open ? "absolute inset-0 z-10 flex bg-background px-2" : "hidden",
        )}
      >
        <Button
          variant="ghost"
          size="icon-lg"
          className="md:hidden"
          aria-label={t("close")}
          onClick={close}
        >
          <BackIcon />
        </Button>
        <Suspense
          fallback={<div className="h-10 w-full max-w-xl rounded-full bg-hover" />}
        >
          <UrlSearchBox onDone={close} />
        </Suspense>
      </div>
    </div>
  );
}
