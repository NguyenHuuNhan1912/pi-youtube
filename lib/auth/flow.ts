import "server-only";
import { type NextRequest, NextResponse } from "next/server";
import { appUrl } from "@/lib/app-url";
import { authConfig, type OAuthFlow } from "./config";
import { authorizationUrl, randomToken } from "./google";
import { safeReturnTo, withParam } from "./return-to";
import { finishFlow, startFlow } from "./session";

export const redirectTo = (path: string) => NextResponse.redirect(`${appUrl()}${path}`, 303);

/** Saves state, nonce and PKCE verifier in an encrypted cookie, then sends the user to Google. */
export async function beginOAuth(
  request: NextRequest,
  flow: OAuthFlow,
  options: { scope: string; loginHint?: string },
) {
  // Read first: without request data Next would prerender this route at build time.
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const config = authConfig();
  if (!config) return redirectTo("/login");

  const secrets = { state: randomToken(), nonce: randomToken(), verifier: randomToken() };
  await startFlow({
    flow,
    ...secrets,
    returnTo,
  });
  return NextResponse.redirect(authorizationUrl(config, flow, { ...options, ...secrets }), 303);
}

/** Checks the callback against the saved flow, then hands over; every failure lands on a page. */
export async function completeOAuth(
  request: NextRequest,
  flow: OAuthFlow,
  errorPath: string,
  onCode: (input: {
    config: NonNullable<ReturnType<typeof authConfig>>;
    code: string;
    verifier: string;
    nonce: string;
  }) => Promise<void>,
) {
  const params = request.nextUrl.searchParams;
  const fail = (code: string) => redirectTo(withParam(errorPath, "error", code));

  const saved = await finishFlow(flow, params.get("state"));
  const config = authConfig();
  if (!saved || !config) return fail("expired");
  if (params.get("error")) return fail("denied");
  const code = params.get("code");
  if (!code) return fail("failed");

  try {
    await onCode({ config, code, verifier: saved.verifier, nonce: saved.nonce });
  } catch (error) {
    // The message never contains tokens; the cause might, so it is not logged.
    console.error(`OAuth ${flow} failed:`, error instanceof Error ? error.message : "unknown");
    return fail("failed");
  }
  return redirectTo(
    withParam(saved.returnTo, "auth", flow === "login" ? "signedIn" : "youtubeConnected"),
  );
}
