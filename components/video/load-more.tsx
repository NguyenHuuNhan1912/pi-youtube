"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

/** A button that can also press itself when it scrolls into view. */
export function LoadMore({
  auto = false,
  pending,
  onLoad,
}: {
  /** Leave off for searches, where every page spends one of 100 daily calls. */
  auto?: boolean;
  pending: boolean;
  onLoad: () => void;
}) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(onLoad);
  useEffect(() => {
    latest.current = onLoad;
  });

  useEffect(() => {
    if (!auto || pending || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && latest.current(),
      { rootMargin: "600px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [auto, pending]);

  return (
    <div ref={ref} className="mt-10 flex justify-center">
      <Button variant="secondary" disabled={pending} onClick={onLoad}>
        {pending ? t("loading") : t("loadMore")}
      </Button>
    </div>
  );
}
