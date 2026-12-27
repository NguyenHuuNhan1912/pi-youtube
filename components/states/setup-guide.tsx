import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ExternalIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

const CREDENTIALS_URL =
  "https://console.cloud.google.com/apis/library/youtube.googleapis.com";

const code = (chunks: ReactNode) => (
  <code className="rounded bg-hover px-1.5 py-0.5 text-[0.875em] text-foreground">
    {chunks}
  </code>
);

/** Shown in place of content while YOUTUBE_API_KEY is missing. */
export function SetupGuide() {
  const t = useTranslations("setup");

  return (
    <section className="grid gap-8 rounded-2xl bg-surface-elevated p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
      <div>
        <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
          {t("title")}
        </h2>
        <p className="mt-3 max-w-prose leading-relaxed text-pretty text-muted-foreground">
          {t("body")}
        </p>
        <Button asChild className="mt-6">
          <a href={CREDENTIALS_URL} target="_blank" rel="noreferrer">
            {t("action")}
            <ExternalIcon />
          </a>
        </Button>
      </div>
      <ol className="flex flex-col gap-5">
        {(["step1", "step2", "step3"] as const).map((step, index) => (
          <li key={step} className="flex gap-4">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft font-numeric text-sm font-semibold text-primary-soft-foreground">
              {index + 1}
            </span>
            <p className="pt-0.5 leading-relaxed">{t.rich(step, { code })}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
