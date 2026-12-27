import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth/config";
import { SCOPE_MANAGE, SCOPE_READ } from "@/lib/auth/google";
import { readGrant, readSession } from "@/lib/auth/session";
import type { SessionInfo } from "@/lib/api-types";

export async function GET() {
  const [user, grant] = await Promise.all([readSession(), readGrant()]);
  const canManage = grant?.scopes.includes(SCOPE_MANAGE) ?? false;
  const info: SessionInfo = {
    configured: authConfig() !== null,
    user: user && {
      id: user.id,
      name: user.name,
      email: user.email,
      picture: user.picture,
    },
    youtube: grant && {
      canRead: canManage || grant.scopes.includes(SCOPE_READ),
      canManage,
    },
  };
  return NextResponse.json(info, { headers: { "Cache-Control": "private, no-store" } });
}
