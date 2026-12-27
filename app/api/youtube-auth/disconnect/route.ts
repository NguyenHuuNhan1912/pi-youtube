import type { NextRequest } from "next/server";
import { revokeToken } from "@/lib/auth/google";
import { clearGrant, readGrant } from "@/lib/auth/session";
import { handle, requireSameOrigin } from "@/lib/server/respond";

export function POST(request: NextRequest) {
  return handle(async () => {
    requireSameOrigin(request);
    const grant = await readGrant();
    await clearGrant();
    // Forgetting the token matters most; Google being unreachable must not block it.
    if (grant) await revokeToken(grant.refreshToken ?? grant.accessToken).catch(() => {});
    return null;
  });
}
