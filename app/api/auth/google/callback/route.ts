import type { NextRequest } from "next/server";
import { completeOAuth } from "@/lib/auth/flow";
import { exchangeCode, OAuthError, verifyIdToken } from "@/lib/auth/google";
import { createSession } from "@/lib/auth/session";

export function GET(request: NextRequest) {
  return completeOAuth(request, "login", "/login", async ({ config, code, verifier, nonce }) => {
    const tokens = await exchangeCode(config, "login", code, verifier);
    if (!tokens.id_token) throw new OAuthError("Google returned no ID token");
    await createSession(await verifyIdToken(config, tokens.id_token, nonce));
  });
}
