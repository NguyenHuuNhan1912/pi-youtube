"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { cn } from "cn";

const URL_PATTERN = /(https?:\/\/[^\s<>"]+)/g;

function linkify(text: string) {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noreferrer nofollow ugc" className="break-all text-primary-text hover:underline">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export function Description({ text, children }: { text: string; children: ReactNode }) {
  const t = useTranslations("watch");
  const [open, setOpen] = useState(false);
  const long = text.length > 200 || text.split("\n").length > 3;

  return (
    <section aria-label={t("description")} className="mt-4 rounded-2xl bg-hover p-4 text-[0.9375rem]">
      <p className="font-medium">{children}</p>
      {text && (
        <p className={cn("mt-1 leading-relaxed break-words whitespace-pre-line", long && !open && "line-clamp-3")}>
          {linkify(text)}
        </p>
      )}
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 font-semibold hover:text-primary-text">
          {t(open ? "showLess" : "showMore")}
        </button>
      )}
    </section>
  );
}
