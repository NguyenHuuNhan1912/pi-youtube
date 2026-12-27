export const YOUTUBE_ERROR_CODES = [
  "configurationRequired",
  "invalidKey",
  "quotaExceeded",
  "forbidden",
  "notFound",
  "network",
  "unexpected",
  "signInRequired",
  "youtubeNotConnected",
  "insufficientScope",
  "authExpired",
  "commentsDisabled",
  "invalidRequest",
] as const;

export type YouTubeErrorCode = (typeof YOUTUBE_ERROR_CODES)[number];

export class YouTubeApiError extends Error {
  readonly code: YouTubeErrorCode;

  constructor(code: YouTubeErrorCode, options?: ErrorOptions) {
    super(`YouTube API error: ${code}`, options);
    this.name = "YouTubeApiError";
    this.code = code;
  }
}

const BY_REASON: Record<string, YouTubeErrorCode> = {
  quotaExceeded: "quotaExceeded",
  dailyLimitExceeded: "quotaExceeded",
  rateLimitExceeded: "quotaExceeded",
  userRateLimitExceeded: "quotaExceeded",
  API_KEY_INVALID: "invalidKey",
  keyInvalid: "invalidKey",
  insufficientPermissions: "insufficientScope",
  ACCESS_TOKEN_SCOPE_INSUFFICIENT: "insufficientScope",
  commentsDisabled: "commentsDisabled",
};

type GoogleErrorBody = {
  error?: {
    errors?: { reason?: string }[];
    details?: { reason?: string }[];
  };
};

/** Maps an HTTP status and Google error body onto one of our codes. */
export function classifyError(
  status: number,
  body: unknown,
  authorized = false,
): YouTubeErrorCode {
  const error = (body as GoogleErrorBody | null)?.error;
  for (const { reason } of [...(error?.errors ?? []), ...(error?.details ?? [])]) {
    if (reason && reason in BY_REASON) return BY_REASON[reason];
  }
  if (status === 429) return "quotaExceeded";
  if (status === 401 && authorized) return "authExpired";
  if (status === 401 || status === 403) return "forbidden";
  if (status === 404) return "notFound";
  return "unexpected";
}
