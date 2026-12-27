import { expect, test } from "@playwright/test";

test("sign-in says when the server is not set up for it", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("Đăng nhập Google chưa được thiết lập", { exact: false })).toBeVisible();
  await page.goto("/login?error=denied");
  await expect(page.locator("main").getByRole("alert")).toHaveText("Bạn đã hủy đăng nhập với Google.");
  await page.getByRole("link", { name: "Tiếp tục với tư cách khách" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test("YouTube account features are visible but switched off", async ({ page, isMobile }) => {
  for (const path of ["/playlists", "/liked", "/settings"]) {
    await page.goto(path);
    const connect = page.locator("main").getByRole("link", { name: "Kết nối YouTube · Sắp có" });
    await expect(connect).toBeDisabled();
    await expect(connect).not.toHaveAttribute("href");
  }
  if (!isMobile) {
    await expect(page.getByRole("link", { name: "Video đã thích · Sắp có" })).toBeDisabled();
  }
});

test("a typed ?auth= marker does not fake a sign-in", async ({ page }) => {
  await page.goto("/?auth=signedIn");
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
});

test("account data needs a session, and writes need our own origin", async ({ request, baseURL }) => {
  const liked = await request.get("/api/me/liked?hl=vi");
  expect([liked.status(), await liked.json()]).toEqual([401, { error: "signInRequired" }]);

  const data = { videoId: "M7lc1UVf-VE", liked: true };
  const own = await request.put("/api/me/rating", { data, headers: { origin: baseURL! } });
  expect(own.status()).toBe(401);
  const reply = await request.post("/api/me/replies", {
    data: { parentId: "abc", text: "hi" },
    headers: { origin: baseURL! },
  });
  expect(reply.status()).toBe(401);
  const foreign = await request.put("/api/me/rating", { data, headers: { origin: "https://evil.example" } });
  expect(foreign.status()).toBe(400);
});

test("the API validates input and reports a missing key", async ({ request }) => {
  expect((await request.get("/api/youtube/popular?hl=xx")).status()).toBe(400);
  expect((await request.get("/api/youtube/nope?hl=vi")).status()).toBe(404);
  const popular = await request.get("/api/youtube/popular?hl=vi");
  expect([popular.status(), await popular.json()]).toEqual([503, { error: "configurationRequired" }]);
  const crossSite = await request.get("/api/youtube/popular?hl=vi", {
    headers: { "sec-fetch-site": "cross-site" },
  });
  expect(crossSite.status()).toBe(400);
});

test("pages carry security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("search filters go into the URL", async ({ page }) => {
  await page.goto("/search?q=lofi");
  await page.getByRole("button", { name: "Bộ lọc" }).click();
  await page.locator("main select").first().selectOption({ index: 1 });
  await expect(page).toHaveURL(/\/search\?q=lofi&\w+=\w+/);
  await page.reload();
  await expect(page.locator("main select").first()).toHaveJSProperty("selectedIndex", 1);
});

test("search suggests completions while typing, even without an API key", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Mở tìm kiếm" }).click();
  const box = page.getByRole("combobox", { name: "Tìm kiếm" });
  await box.fill("đen vâu");
  await page.getByRole("option", { name: "đen vâu lofi" }).click();
  await expect(page).toHaveURL(/q=%C4%91en(\+|%20)v%C3%A2u(\+|%20)lofi/i);
});
