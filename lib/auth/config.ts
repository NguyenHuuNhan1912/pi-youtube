import "server-only";

import { appUrl } from "@/lib/app-url";

export type AuthConfig = {
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
};

/** Null while the Google or session variables are missing or too weak to use. */
export function authConfig(): AuthConfig | null {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const sessionSecret = process.env.SESSION_SECRET;
  if (!clientId || !clientSecret || !sessionSecret || sessionSecret.length < 32) {
    return null;
  }
  return { clientId, clientSecret, sessionSecret };
}

export type OAuthFlow = "login" | "youtube";

export function redirectUri(flow: OAuthFlow) {
  return flow === "login"
    ? process.env.GOOGLE_OAUTH_REDIRECT_URI || `${appUrl()}/api/auth/google/callback`
    : `${appUrl()}/api/youtube-auth/callback`;
}
