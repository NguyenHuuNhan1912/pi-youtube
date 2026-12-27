import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { appUrl } from "@/lib/app-url";
import { youtubeAccountEnabled } from "@/lib/features";
import { YouTubeApiError } from "@/lib/youtube/errors";
import { authConfig, type OAuthFlow } from "./config";
import { OAuthError, refreshAccessToken, SCOPE_MANAGE, type TokenResponse } from "./google";
import { seal, unseal } from "./seal";

const SESSION_COOKIE = "pi_session";
const YOUTUBE_COOKIE = "pi_youtube";
const FLOW_COOKIE = "pi_oauth";

const MONTH = 60 * 60 * 24 * 30;
const FLOW_MAX_AGE = 60 * 10;

const userSchema = z.object({
  /** Internal ID, derived from the Google subject; never the email. */
  id: z.string(),
  googleSub: z.string(),
  name: z.string(),
  email: z.string().optional(),
  picture: z.string().optional(),
  lastLogin: z.number(),
});
export type SessionUser = z.infer<typeof userSchema>;

const youtubeSchema = z.object({
  userId: z.string(),
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  expiresAt: z.number(),
  scopes: z.array(z.string()),
});
export type YouTubeGrant = z.infer<typeof youtubeSchema>;

const flowSchema = z.object({
  flow: z.enum(["login", "youtube"]),
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  returnTo: z.string(),
});
type FlowState = z.infer<typeof flowSchema>;

async function setCookie(
  name: string,
  payload: Record<string, unknown>,
  maxAge: number,
) {
  (await cookies()).set(name, await seal(payload, name, maxAge), {
    httpOnly: true,
    secure: appUrl().startsWith("https:"),
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

async function readCookie<Schema extends z.ZodType>(name: string, schema: Schema) {
  return unseal((await cookies()).get(name)?.value, name, schema);
}

export const startFlow = (state: FlowState) => setCookie(FLOW_COOKIE, state, FLOW_MAX_AGE);

/** Single use: the cookie is gone after this, whatever the outcome. */
export async function finishFlow(flow: OAuthFlow, state: string | null) {
  const saved = await readCookie(FLOW_COOKIE, flowSchema);
  (await cookies()).delete(FLOW_COOKIE);
  return saved && saved.flow === flow && saved.state === state ? saved : null;
}

export async function createSession(claims: {
  sub: string;
  name?: string;
  email?: string;
  picture?: string;
}) {
  const config = authConfig();
  if (!config) throw new Error("Authentication is not configured");
  const user: SessionUser = {
    id: createHmac("sha256", config.sessionSecret).update(claims.sub).digest("hex").slice(0, 32),
    googleSub: claims.sub,
    name: claims.name || claims.email || "Google",
    email: claims.email,
    picture: claims.picture,
    lastLogin: Date.now(),
  };
  await setCookie(SESSION_COOKIE, user, MONTH);
}

export const readSession = () => readCookie(SESSION_COOKIE, userSchema);

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(YOUTUBE_COOKIE);
}

/** The saved grant, if it belongs to the signed-in user. May hold an expired access token. */
export async function readGrant() {
  if (!youtubeAccountEnabled) return null;
  const [user, grant] = await Promise.all([
    readSession(),
    readCookie(YOUTUBE_COOKIE, youtubeSchema),
  ]);
  return user && grant?.userId === user.id ? grant : null;
}

export async function saveGrant(userId: string, tokens: TokenResponse, previousRefreshToken?: string) {
  const grant: YouTubeGrant = {
    userId,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? previousRefreshToken,
    // Renew a minute early so a token never expires mid-request.
    expiresAt: Date.now() + (tokens.expires_in - 60) * 1000,
    scopes: tokens.scope.split(" ").filter(Boolean),
  };
  await setCookie(YOUTUBE_COOKIE, grant, MONTH);
  return grant;
}

export async function clearGrant() {
  (await cookies()).delete(YOUTUBE_COOKIE);
}

/** A usable access token for the signed-in user, or a typed reason why there is none. */
export async function requireYouTubeAccess(access: "read" | "manage"): Promise<string> {
  const config = authConfig();
  if (!config || !(await readSession())) throw new YouTubeApiError("signInRequired");

  let grant = await readGrant();
  if (!grant) throw new YouTubeApiError("youtubeNotConnected");
  if (access === "manage" && !grant.scopes.includes(SCOPE_MANAGE)) {
    throw new YouTubeApiError("insufficientScope");
  }

  if (grant.expiresAt <= Date.now()) {
    if (!grant.refreshToken) throw new YouTubeApiError("authExpired");
    try {
      const tokens = await refreshAccessToken(config, grant.refreshToken);
      grant = await saveGrant(
        grant.userId,
        { ...tokens, scope: tokens.scope || grant.scopes.join(" ") },
        grant.refreshToken,
      );
    } catch (cause) {
      const revoked = cause instanceof OAuthError && cause.revoked;
      if (revoked) await clearGrant();
      throw new YouTubeApiError(revoked ? "authExpired" : "network", { cause });
    }
  }
  return grant.accessToken;
}
