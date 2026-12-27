import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { type AuthConfig, type OAuthFlow, redirectUri } from "./config";

export const SCOPE_READ = "https://www.googleapis.com/auth/youtube.readonly";
/** Covers ratings, subscriptions, playlists and comments. */
export const SCOPE_MANAGE = "https://www.googleapis.com/auth/youtube.force-ssl";

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

const tokenSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  scope: z.string().default(""),
  refresh_token: z.string().optional(),
  id_token: z.string().optional(),
});
export type TokenResponse = z.infer<typeof tokenSchema>;

export class OAuthError extends Error {
  /** True when Google says the grant itself is dead, not just unreachable. */
  readonly revoked: boolean;
  constructor(message: string, revoked = false) {
    super(message);
    this.name = "OAuthError";
    this.revoked = revoked;
  }
}

export const randomToken = () => randomBytes(32).toString("base64url");

export function authorizationUrl(
  config: AuthConfig,
  flow: OAuthFlow,
  options: { state: string; nonce: string; verifier: string; scope: string; loginHint?: string },
) {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri(flow),
    response_type: "code",
    scope: options.scope,
    state: options.state,
    nonce: options.nonce,
    code_challenge: createHash("sha256").update(options.verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  if (flow === "youtube") {
    // Offline access and consent are what make Google return a refresh token.
    params.set("access_type", "offline");
    params.set("prompt", "consent");
    params.set("include_granted_scopes", "true");
  } else {
    params.set("prompt", "select_account");
  }
  if (options.loginHint) params.set("login_hint", options.loginHint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(10_000),
  });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = (json as { error?: string } | null)?.error;
    throw new OAuthError(`Token request failed (${response.status})`, reason === "invalid_grant");
  }
  return tokenSchema.parse(json);
}

export function exchangeCode(config: AuthConfig, flow: OAuthFlow, code: string, verifier: string) {
  return tokenRequest({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: redirectUri(flow),
  });
}

export function refreshAccessToken(config: AuthConfig, refreshToken: string) {
  return tokenRequest({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });
}

export async function revokeToken(token: string) {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    body: new URLSearchParams({ token }),
    signal: AbortSignal.timeout(10_000),
  });
}

const idTokenSchema = z.object({
  sub: z.string(),
  nonce: z.string(),
  email: z.string().optional(),
  name: z.string().optional(),
  picture: z.string().optional(),
});

export async function verifyIdToken(config: AuthConfig, idToken: string, nonce: string) {
  const { payload } = await jwtVerify(idToken, googleKeys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId,
  });
  const claims = idTokenSchema.parse(payload);
  if (claims.nonce !== nonce) throw new OAuthError("ID token nonce mismatch");
  return claims;
}
