// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const features = vi.hoisted(() => ({ enabled: true }));
vi.mock("@/lib/features", () => ({
  get youtubeAccountEnabled() {
    return features.enabled;
  },
}));

import { GET as startLogin } from "@/app/api/auth/google/route";
import { GET as finishLogin } from "@/app/api/auth/google/callback/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as session } from "@/app/api/auth/session/route";
import { GET as connect } from "@/app/api/youtube-auth/connect/route";
import { GET as finishConnect } from "@/app/api/youtube-auth/callback/route";
import { safeReturnTo } from "@/lib/auth/return-to";
import { requireYouTubeAccess, saveGrant } from "@/lib/auth/session";
import { SCOPE_MANAGE, SCOPE_READ } from "@/lib/auth/google";

const APP = "http://localhost:3000";
const request = (path: string, init?: { method: string; headers?: Record<string, string> }) =>
  new NextRequest(`${APP}${path}`, init);
const location = (response: Response) => new URL(response.headers.get("location")!);

/** Stands in for Google's token and key endpoints; nothing here contacts Google. */
let keys: CryptoKeyPair;
let nonce = "";
let tokenRequests: URLSearchParams[] = [];
let tokenResponse: () => Promise<Response>;

const idToken = () =>
  new SignJWT({ nonce, name: "An", email: "an@example.com" })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer("https://accounts.google.com")
    .setAudience("client-id")
    .setSubject("google-sub-1")
    .setExpirationTime("5m")
    .sign(keys.privateKey);

beforeAll(async () => {
  keys = (await generateKeyPair("RS256", { extractable: true })) as CryptoKeyPair;
  const jwk = { ...(await exportJWK(keys.publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  vi.stubEnv("NEXT_PUBLIC_APP_URL", APP);
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "client-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret");
  vi.stubEnv("SESSION_SECRET", "x".repeat(32));
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/certs")) return Response.json({ keys: [jwk] });
    if (url === "https://oauth2.googleapis.com/token") {
      tokenRequests.push(new URLSearchParams(String(init?.body)));
      return tokenResponse();
    }
    throw new Error(`Unexpected request to ${url}`);
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
beforeEach(() => {
  jar.clear();
  tokenRequests = [];
  tokenResponse = async () =>
    Response.json({ access_token: "at", expires_in: 3600, scope: "openid", id_token: await idToken() });
});

async function begin(returnTo = "/settings") {
  const url = location(await startLogin(request(`/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`)));
  nonce = url.searchParams.get("nonce")!;
  return url.searchParams;
}
async function signIn() {
  const params = await begin();
  return finishLogin(request(`/api/auth/google/callback?code=c&state=${params.get("state")}`));
}

describe("safeReturnTo", () => {
  it.each([
    ["/watch/abc?t=1", "/watch/abc?t=1"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["/.//evil.example", "/"],
    ["/api/auth/logout", "/"],
    ["javascript:alert(1)", "/"],
    [null, "/"],
  ])("%s -> %s", (input, expected) => expect(safeReturnTo(input)).toBe(expected));
});

describe("Google sign-in", () => {
  it("asks only for identity, with state, nonce and PKCE", async () => {
    const params = await begin();
    expect(params.get("scope")).toBe("openid email profile");
    expect(params.get("code_challenge_method")).toBe("S256");
    expect(params.get("state")).toBeTruthy();
    expect(params.get("nonce")).toBeTruthy();
    // The verifier leaves the server only inside the encrypted cookie.
    expect(params.has("code_verifier")).toBe(false);
  });

  it("creates a session whose ID is not the email", async () => {
    const target = location(await signIn());
    expect(target.pathname + target.search).toBe("/settings?auth=signedIn");
    expect(tokenRequests[0].get("code_verifier")).toBeTruthy();

    const info = await (await session()).json();
    expect(info.user).toMatchObject({ name: "An", email: "an@example.com" });
    expect(info.user.id).not.toContain("an@example.com");
    expect(info.user.id).not.toBe("google-sub-1");
    expect(info.youtube).toBeNull();
    expect(jar.get("pi_session")).not.toContain("an@example.com");
  });

  it("rejects a wrong state without exchanging the code", async () => {
    await begin();
    const target = location(await finishLogin(request("/api/auth/google/callback?code=c&state=forged")));
    expect(target.pathname + target.search).toBe("/login?error=expired");
    expect(tokenRequests).toHaveLength(0);
    expect(jar.has("pi_session")).toBe(false);
  });

  it("cannot be replayed", async () => {
    const params = await begin();
    const url = `/api/auth/google/callback?code=c&state=${params.get("state")}`;
    await finishLogin(request(url));
    expect(location(await finishLogin(request(url))).searchParams.get("error")).toBe("expired");
  });

  it("rejects an ID token with another nonce", async () => {
    const params = await begin();
    nonce = "other";
    const url = `/api/auth/google/callback?code=c&state=${params.get("state")}`;
    expect(location(await finishLogin(request(url))).searchParams.get("error")).toBe("failed");
    expect(jar.has("pi_session")).toBe(false);
  });

  it("reports a cancelled sign-in", async () => {
    const params = await begin();
    const url = `/api/auth/google/callback?error=access_denied&state=${params.get("state")}`;
    expect(location(await finishLogin(request(url))).searchParams.get("error")).toBe("denied");
  });

  it("treats a tampered session cookie as signed out", async () => {
    await signIn();
    jar.set("pi_session", `${jar.get("pi_session")!.slice(0, -4)}AAAA`);
    expect((await (await session()).json()).user).toBeNull();
  });

  it("signs out only for requests from the app itself", async () => {
    await signIn();
    const attack = { method: "POST", headers: { origin: "https://evil.example" } };
    expect((await logout(request("/api/auth/logout", attack))).status).toBe(400);
    expect(jar.has("pi_session")).toBe(true);
    await logout(request("/api/auth/logout", { method: "POST", headers: { origin: APP } }));
    expect(jar.has("pi_session")).toBe(false);
  });
});

describe("YouTube connection", () => {
  it("needs a session first", async () => {
    const target = location(await connect(request("/api/youtube-auth/connect?returnTo=/playlists")));
    expect(target.pathname + target.search).toBe("/login?returnTo=%2Fplaylists");
  });

  it("asks for write access only when requested, and stores what was granted", async () => {
    await signIn();
    const read = location(await connect(request("/api/youtube-auth/connect")));
    expect(read.searchParams.get("scope")).toBe(SCOPE_READ);
    const manage = location(await connect(request("/api/youtube-auth/connect?access=manage")));
    expect(manage.searchParams.get("scope")).toContain(SCOPE_MANAGE);

    // The user unticked the write permission on Google's screen.
    tokenResponse = async () =>
      Response.json({ access_token: "yt", refresh_token: "rt", expires_in: 3600, scope: SCOPE_READ });
    await finishConnect(request(`/api/youtube-auth/callback?code=c&state=${manage.searchParams.get("state")}`));

    const text = await (await session()).text();
    expect(JSON.parse(text).youtube).toEqual({ canRead: true, canManage: false });
    expect(text).not.toMatch(/"yt"|"rt"/);
    await expect(requireYouTubeAccess("read")).resolves.toBe("yt");
    await expect(requireYouTubeAccess("manage")).rejects.toMatchObject({ code: "insufficientScope" });
  });

  it("renews an expired token, and forgets a revoked one", async () => {
    await signIn();
    const { user } = await (await session()).json();
    const expired = { access_token: "old", refresh_token: "rt", expires_in: -1, scope: SCOPE_READ };
    await saveGrant(user.id, expired);

    tokenResponse = async () => Response.json({ access_token: "new", expires_in: 3600 });
    await expect(requireYouTubeAccess("read")).resolves.toBe("new");
    expect(tokenRequests.at(-1)?.get("refresh_token")).toBe("rt");

    await saveGrant(user.id, expired);
    tokenResponse = async () => Response.json({ error: "invalid_grant" }, { status: 400 });
    await expect(requireYouTubeAccess("read")).rejects.toMatchObject({ code: "authExpired" });
    expect(jar.has("pi_youtube")).toBe(false);
  });

  it("is unavailable while the feature is switched off, even with a saved grant", async () => {
    await signIn();
    const { user } = await (await session()).json();
    await saveGrant(user.id, { access_token: "yt", expires_in: 3600, scope: SCOPE_READ });
    features.enabled = false;
    try {
      expect((await (await session()).json()).youtube).toBeNull();
      await expect(requireYouTubeAccess("read")).rejects.toMatchObject({ code: "youtubeNotConnected" });
      expect(location(await connect(request("/api/youtube-auth/connect"))).pathname).toBe("/settings");
    } finally {
      features.enabled = true;
    }
  });

  it("ignores a grant that belongs to another user", async () => {
    await signIn();
    await saveGrant("someone-else", { access_token: "a", expires_in: 3600, scope: SCOPE_READ });
    await expect(requireYouTubeAccess("read")).rejects.toMatchObject({ code: "youtubeNotConnected" });
  });
});
