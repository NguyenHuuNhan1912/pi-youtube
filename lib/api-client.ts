import { YOUTUBE_ERROR_CODES, YouTubeApiError, type YouTubeErrorCode } from "@/lib/youtube/errors";

const isErrorCode = (value: unknown): value is YouTubeErrorCode =>
  YOUTUBE_ERROR_CODES.includes(value as YouTubeErrorCode);

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (cause) {
    if (init.signal?.aborted) throw cause;
    throw new YouTubeApiError("network", { cause });
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (body as { error?: unknown } | null)?.error;
    throw new YouTubeApiError(isErrorCode(code) ? code : "unexpected");
  }
  return body as T;
}

export function apiGet<T>(
  path: string,
  params: Record<string, string | undefined> = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
  return request<T>(`${path}?${query}`, { signal });
}

export function apiSend<T = null>(method: "POST" | "PUT" | "DELETE", path: string, body: unknown = {}) {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const errorCode = (error: unknown): YouTubeErrorCode =>
  error instanceof YouTubeApiError ? error.code : "unexpected";
