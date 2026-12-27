import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { youtubeGet } from "@/lib/youtube/client";
import { formatDuration } from "@/lib/youtube/duration";
import { classifyError } from "@/lib/youtube/errors";

describe("formatDuration", () => {
  it.each([
    ["PT45S", "0:45"],
    ["PT3M7S", "3:07"],
    ["PT1H2M3S", "1:02:03"],
    ["PT2H", "2:00:00"],
    ["P1DT1H", "25:00:00"],
    ["P0D", null],
    ["nonsense", null],
    [undefined, null],
  ])("%s -> %s", (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
  });
});

describe("classifyError", () => {
  const withReason = (reason: string) => ({ error: { errors: [{ reason }] } });

  it.each([
    [403, withReason("quotaExceeded"), "quotaExceeded"],
    [429, null, "quotaExceeded"],
    [
      400,
      { error: { errors: [{ reason: "badRequest" }], details: [{ reason: "API_KEY_INVALID" }] } },
      "invalidKey",
    ],
    [403, withReason("accessNotConfigured"), "forbidden"],
    [404, null, "notFound"],
    [500, "<html>", "unexpected"],
  ])("%s %j -> %s", (status, body, expected) => {
    expect(classifyError(status, body)).toBe(expected);
  });
});

describe("youtubeGet", () => {
  const schema = z.object({ items: z.array(z.string()) });
  const fetchMock = vi.fn<typeof fetch>();
  const get = () => youtubeGet("videos", { part: "id" }, schema);

  beforeEach(() => {
    vi.stubEnv("YOUTUBE_API_KEY", "secret-key");
    vi.stubGlobal("fetch", fetchMock.mockReset());
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does not call YouTube without a key", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");
    await expect(get()).rejects.toMatchObject({ code: "configurationRequired" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the key out of the URL", async () => {
    fetchMock.mockResolvedValue(Response.json({ items: ["a"] }));
    await expect(get()).resolves.toEqual({ items: ["a"] });
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("secret-key");
  });

  it("does not retry client errors", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: { errors: [{ reason: "quotaExceeded" }] } }, { status: 403 }),
    );
    await expect(get()).rejects.toMatchObject({ code: "quotaExceeded" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries server and network errors, then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(Response.json({ items: [] }));
    await expect(get()).resolves.toEqual({ items: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("rejects a response with an unknown shape", async () => {
    fetchMock.mockResolvedValue(Response.json({ surprise: true }));
    await expect(get()).rejects.toMatchObject({ code: "unexpected" });
  });
});
