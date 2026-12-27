import type { NextRequest } from "next/server";
import { beginOAuth, redirectTo } from "@/lib/auth/flow";
import { SCOPE_MANAGE, SCOPE_READ } from "@/lib/auth/google";
import { safeReturnTo } from "@/lib/auth/return-to";
import { readSession } from "@/lib/auth/session";
import { youtubeAccountEnabled } from "@/lib/features";

/** ?access=manage asks for write access; anything else asks to read only. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  if (!youtubeAccountEnabled) return redirectTo("/settings");
  const user = await readSession();
  if (!user) {
    const returnTo = safeReturnTo(query.get("returnTo"));
    return redirectTo(`/login?${new URLSearchParams({ returnTo })}`);
  }
  const manage = query.get("access") === "manage";
  return beginOAuth(request, "youtube", {
    scope: manage ? `${SCOPE_READ} ${SCOPE_MANAGE}` : SCOPE_READ,
    loginHint: user.email,
  });
}
