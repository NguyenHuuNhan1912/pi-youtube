import { readFileSync } from "node:fs";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";

type Tree = { [key: string]: string | Tree };

const load = (locale: string): Tree =>
  JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));

function flatten(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[prefix + key, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );
}

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)(?=[},])|<(\w+)>/g)].map((match) => match[1] ?? `<${match[2]}>`);

const reference = new Map(flatten(load("vi")));

describe.each(routing.locales)("messages/%s.json", (locale) => {
  const messages = new Map(flatten(load(locale)));

  it("has exactly the reference keys", () => {
    expect([...messages.keys()].sort()).toEqual([...reference.keys()].sort());
  });

  it("uses the same placeholders", () => {
    for (const [key, text] of reference) {
      expect(new Set(placeholders(messages.get(key) ?? "")), key).toEqual(
        new Set(placeholders(text)),
      );
    }
  });

  it("formats plurals", () => {
    const t = createTranslator({
      locale,
      messages: load(locale) as never,
      onError: (error) => {
        throw error;
      },
    }) as unknown as (key: string, values: Record<string, unknown>) => string;

    for (const count of [0, 1, 5]) {
      expect(t("settings.searchHistoryCount", { count })).toBeTruthy();
      expect(t("video.views", { count, formatted: String(count) })).toContain(
        String(count),
      );
    }
  });
});
