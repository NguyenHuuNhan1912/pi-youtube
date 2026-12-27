import "server-only";
import type { z } from "zod";
import { classifyError, YouTubeApiError } from "./errors";

const API_BASE = "https://www.googleapis.com/youtube/v3";
const TIMEOUT_MS = 8_000;
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 250;

export function isYouTubeConfigured() {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type Params = Record<string, string | undefined>;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  params?: Params;
  body?: unknown;
  /** Acts as the signed-in user. Without it the request uses the server's API key. */
  accessToken?: string;
};

/**
 * The only place that talks to the YouTube Data API. Reads are retried after
 * network failures and 5xx responses. 4xx is never retried, since that would
 * only burn quota, and neither are writes, since they could apply twice.
 */
export async function youtubeRequest(
  resource: string,
  { method = "GET", params = {}, body, accessToken }: RequestOptions,
): Promise<unknown> {
  const headers: Record<string, string> = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) throw new YouTubeApiError("configurationRequired");
    // Sent as a header so the key never lands in a logged URL.
    headers["X-Goog-Api-Key"] = key;
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
  const attempts = method === "GET" ? MAX_ATTEMPTS : 1;
  let failure = new YouTubeApiError("unexpected");

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await wait(RETRY_BASE_MS * 2 ** (attempt - 1));

    let response: Response;
    try {
      response = await fetch(`${API_BASE}/${resource}?${query}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (cause) {
      failure = new YouTubeApiError("network", { cause });
      continue;
    }

    const json: unknown = await response.json().catch(() => null);
    if (response.ok) return json;

    failure = new YouTubeApiError(
      classifyError(response.status, json, accessToken !== undefined),
    );
    if (response.status < 500) throw failure;
  }

  throw failure;
}

export async function youtubeGet<Schema extends z.ZodType>(
  resource: string,
  params: Params,
  schema: Schema,
  accessToken?: string,
): Promise<z.infer<Schema>> {
  const parsed = schema.safeParse(await youtubeRequest(resource, { params, accessToken }));
  if (!parsed.success) throw new YouTubeApiError("unexpected", { cause: parsed.error });
  return parsed.data;
}
