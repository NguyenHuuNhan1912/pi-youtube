import type { NextRequest } from "next/server";
import { completeOAuth } from "@/lib/auth/flow";
import { exchangeCode, OAuthError } from "@/lib/auth/google";
import { readSession, saveGrant } from "@/lib/auth/session";

export function GET(request: NextRequest) {
  return completeOAuth(request, "youtube", "/settings", async ({ config, code, verifier }) => {
    const user = await readSession();
    if (!user) throw new OAuthError("No session to attach YouTube to");
    await saveGrant(user.id, await exchangeCode(config, "youtube", code, verifier));
  });
}
