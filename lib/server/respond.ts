import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { appUrl } from "@/lib/app-url";
import type { YouTubeResult } from "@/lib/youtube/api";
import { YouTubeApiError, type YouTubeErrorCode } from "@/lib/youtube/errors";

const STATUS: Record<YouTubeErrorCode, number> = {
  configurationRequired: 503,
  invalidKey: 503,
  quotaExceeded: 429,
  forbidden: 403,
  notFound: 404,
  network: 502,
  unexpected: 500,
  signInRequired: 401,
  youtubeNotConnected: 403,
  insufficientScope: 403,
  authExpired: 401,
  commentsDisabled: 403,
  invalidRequest: 400,
};

export function requireSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin !== request.nextUrl.origin && origin !== appUrl()) {
    throw new YouTubeApiError("invalidRequest");
  }
}

/** Keeps other sites from spending this app's YouTube quota through its API. */
export function requireOwnPage(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") throw new YouTubeApiError("invalidRequest");
}

/** Cached functions return failures as values; turn them back into errors here. */
export function unwrap<T>(result: YouTubeResult<T>): T {
  if (!result.ok) throw new YouTubeApiError(result.code);
  return result.data;
}

export async function handle(run: () => Promise<unknown>) {
  try {
    return NextResponse.json(await run(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const code =
      error instanceof YouTubeApiError
        ? error.code
        : error instanceof ZodError || error instanceof SyntaxError
          ? "invalidRequest"
          : "unexpected";
    if (code === "unexpected") console.error("API route failed:", error);
    return NextResponse.json({ error: code }, { status: STATUS[code] });
  }
}
