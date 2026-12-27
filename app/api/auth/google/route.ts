import type { NextRequest } from "next/server";
import { beginOAuth } from "@/lib/auth/flow";

export function GET(request: NextRequest) {
  return beginOAuth(request, "login", { scope: "openid email profile" });
}
