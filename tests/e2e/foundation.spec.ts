import { expect, type Page, test } from "@playwright/test";

const PAGES = [
  "/",
  "/explore",
  "/category/news",
  "/shorts",
  "/music",
  "/feed",
  "/history",
  "/playlists",
  "/library",
  "/favorites",
  "/liked",
  "/settings",
  "/de/settings",
  "/search?q=lofi",
  "/watch/M7lc1UVf-VE",
  "/login",
  "/hi/privacy",
];

const themeOf = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.theme);

test("home explains the missing API key instead of faking videos", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("heading", { name: "Kết nối với YouTube để bắt đầu" })).toBeVisible();
});

test("loads without console errors", async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  // Without a key the API answers 503 (401 for account data), which Chrome logs by itself.
  page.on("console", (message) => {
    const text = message.text();
    if (message.type() === "error" && !/status of (503|401)/.test(text)) {
      errors.push(`${page.url()} ${text}`);
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("main h1, main h2").first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("theme choice survives a reload and is set before first paint", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/settings");
  expect(await themeOf(page)).toBe("light");
  await page.getByText("Tối", { exact: true }).click();
  await expect.poll(() => themeOf(page)).toBe("dark");

  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      const scope = window as unknown as { firstTheme?: string };
      scope.firstTheme ??= document.documentElement.dataset.theme;
    });
  });
  await page.reload();
  expect(
    await page.evaluate(() => (window as unknown as { firstTheme?: string }).firstTheme),
  ).toBe("dark");
  await expect(page.getByRole("radio", { name: "Tối" })).toBeChecked();
});

test("system theme follows the device", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await themeOf(page)).toBe("dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => themeOf(page)).toBe("light");
});

test("language switch changes text and URL, and is remembered", async ({ page }) => {
  await page.goto("/settings");
  await page.getByText("日本語").click();
  await expect(page).toHaveURL(/\/ja\/settings$/);
  await expect(page.getByRole("heading", { level: 1, name: "設定" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");

  await page.goto("/");
  await expect(page).toHaveURL(/\/ja$/);

  await page.goto("/ja/settings");
  await page.getByText("Tiếng Việt").click();
  await expect(page.getByRole("heading", { level: 1, name: "Cài đặt" })).toBeVisible();
  await expect(page).toHaveURL(/localhost:\d+\/settings$/);
});

test.describe("English browser", () => {
  test.use({ locale: "en-US" });
  test("still starts in Vietnamese", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });
});

test("search submits, updates the URL and is offered again from history", async ({ page, isMobile }) => {
  await page.goto("/");
  const openSearch = async () => {
    if (isMobile) await page.getByRole("button", { name: "Mở tìm kiếm" }).click();
  };
  await openSearch();
  const box = page.getByRole("combobox", { name: "Tìm kiếm" });
  await box.fill("nhạc lofi");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=nh/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("nhạc lofi");

  await page.goto("/");
  await openSearch();
  await box.fill("lofi");
  await expect(page.getByRole("option", { name: /nhạc lofi/ })).toBeVisible();
  await box.press("ArrowDown");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=nh/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("nhạc lofi");

  await page.goto("/settings");
  await page.getByRole("button", { name: "Xóa lịch sử tìm kiếm" }).click();
  await expect(page.getByText("Đã xóa lịch sử tìm kiếm")).toBeVisible();
  await expect(page.getByText("Chưa có từ khóa nào")).toBeVisible();
});

test("every navigation link leads somewhere", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page
    .locator("nav a:not([aria-disabled])")
    .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href")!))]);
  expect(hrefs.length).toBeGreaterThan(10);
  for (const href of hrefs) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test("unknown pages show the localized not-found page", async ({ page }) => {
  await page.goto("/khong-ton-tai");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang này" })).toBeVisible();
});

for (const path of PAGES) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    for (const width of [undefined, 320]) {
      if (width) await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      await expect(page.locator("main h1, main h2").first()).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    }
  });
}

test("navigation adapts to the screen", async ({ page }, info) => {
  await page.goto("/");
  const sidebar = page.getByRole("complementary");
  const bottomNav = page.getByRole("navigation", { name: "Điều hướng nhanh" });
  const toggle = page.getByRole("button", { name: "Mở hoặc thu gọn menu" });

  if (info.project.name === "desktop") {
    await expect(bottomNav).toBeHidden();
    await expect(sidebar.getByText("Trang chủ")).toBeVisible();
    await toggle.click();
    await expect(sidebar.getByText("Trang chủ")).toBeHidden();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-sidebar", "collapsed");
    await sidebar.getByRole("link", { name: "Trang chủ" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("Trang chủ");
    return;
  }

  await (info.project.name === "tablet"
    ? expect(sidebar).toBeVisible()
    : expect(bottomNav).toBeVisible());
  await toggle.click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("link", { name: "Lịch sử xem" }).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(drawer).toBeHidden();
});
