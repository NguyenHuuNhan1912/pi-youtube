import { describe, expect, it } from "vitest";
import { artistFromChannel, phrasesFromTitle, suggest } from "@/lib/suggestions";

const texts = (...args: Parameters<typeof suggest>) => suggest(...args).map(({ text }) => text);

describe("phrases", () => {
  it.each([
    ["Tìm Em - Quốc Thiên ft. HNGLE | Live Concert SKYNOTE 2026", ["tìm em", "quốc thiên ft. hngle"]],
    ["SON TUNG M-TP | SUPERCAR | OFFICIAL MUSIC VIDEO", ["son tung m-tp", "supercar"]],
    ["Anh Đã Xứng Đáng Với Em Chưa? (prod. by KADO)", ["anh đã xứng đáng với em chưa"]],
  ])("%s", (title, expected) => expect(phrasesFromTitle(title)).toEqual(expected));

  it("cleans channel names", () => {
    expect(artistFromChannel("Sơn Tùng M-TP Official")).toBe("sơn tùng m-tp");
    expect(artistFromChannel("Binz - Topic")).toBe("binz");
  });
});

describe("suggest", () => {
  const phrases = ["chúng ta của hiện tại", "sơn tùng m-tp", "đôi mắt", "em của ngày hôm qua"];

  it("ignores accents and finds words anywhere, beginnings first", () => {
    expect(texts("son tu", [], phrases)[0]).toBe("sơn tùng m-tp");
    expect(texts("doi", [], phrases)[0]).toBe("đôi mắt");
    expect(texts("em", [], ["tìm em", ...phrases]).slice(0, 2)).toEqual(["em của ngày hôm qua", "tìm em"]);
    expect(texts("ngay hom", [], phrases)[0]).toBe("em của ngày hôm qua");
  });

  it("puts own searches first, without repeats or the exact input", () => {
    expect(suggest("đôi", ["Đôi mắt"], phrases)[0]).toEqual({ text: "Đôi mắt", fromHistory: true });
    expect(texts("đôi", ["Đôi mắt"], phrases).filter((text) => /mắt/.test(text))).toHaveLength(1);
    expect(texts("đôi mắt", ["đôi mắt"], phrases)).not.toContain("đôi mắt");
  });

  it("still helps when nothing matches", () => {
    expect(texts("bài lạ", [], phrases)).toContain("bài lạ remix");
  });

  it("offers recent searches and popular names before typing", () => {
    expect(texts("", ["jazz"], phrases)).toEqual(["jazz", ...phrases]);
  });
});
