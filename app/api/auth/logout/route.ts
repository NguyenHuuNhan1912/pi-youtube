import type { NextRequest } from "next/server";
import { clearSession } from "@/lib/auth/session";
import { handle, requireSameOrigin } from "@/lib/server/respond";

export function POST(request: NextRequest) {
  return handle(async () => {
    requireSameOrigin(request);
    await clearSession();
    return null;
  });
}
