import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

/**
 * Vietnamese is the product default regardless of the browser's language, so
 * Accept-Language is ignored. A language picked in Settings (cookie) still wins.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("accept-language");
  return handleI18n(new NextRequest(request, { headers }));
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
