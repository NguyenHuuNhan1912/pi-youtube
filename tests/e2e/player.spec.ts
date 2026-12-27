import { expect, type Page, test } from "@playwright/test";

/**
 * Plays public videos in YouTube's real player, so this file needs internet
 * access. It needs no API key: only video details come from the Data API.
 */
const A = "M7lc1UVf-VE"; // the video in YouTube's own IFrame API documentation
const B = "aqz-KE-bpKQ"; // Big Buck Bunny, Creative Commons

test.use({
  launchOptions: { args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] },
});

const track = (id: string, title: string) => ({ id, title, channelId: "", channelTitle: "", fetchedAt: Date.now() });

/** Starts with two videos queued, as if they had been added from a list. */
const seedQueue = (page: Page) =>
  page.addInitScript((queue) => {
    if (localStorage.getItem("pi.player")) return;
    localStorage.setItem("pi.player", JSON.stringify({ state: { queue, index: 0, volume: 100 }, version: 0 }));
  }, [track(A, "Video A"), track(B, "Video B")]);

const player = (page: Page) => page.getByRole("region", { name: "Trình phát", exact: true });
const videoTime = (page: Page) =>
  page.frameLocator('iframe[src*="youtube.com/embed"]').locator("video").evaluate((video: HTMLVideoElement) => video.currentTime);

test("keeps playing in one player while moving around the app", async ({ page, isMobile }) => {
  test.slow();
  await seedQueue(page);
  await page.goto(`/watch/${A}`);
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect.poll(() => videoTime(page), { timeout: 30_000 }).toBeGreaterThan(1);

  // The player covers its place on the page exactly.
  const main = await page.locator("main").boundingBox();
  const docked = await player(page).boundingBox();
  expect(docked!.width / docked!.height).toBeCloseTo(16 / 9, 1);
  expect(docked!.x).toBeGreaterThanOrEqual(main!.x);

  // Leaving the page shrinks the same iframe instead of loading a new one.
  await page.locator("iframe").evaluate((frame) => (frame.dataset.mark = "same"));
  const before = await videoTime(page);
  await page.getByRole("link", { name: isMobile ? "Âm nhạc" : "Lịch sử xem" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(player(page).getByRole("button", { name: "Tạm dừng" })).toBeVisible();
  await expect(page.locator('iframe[data-mark="same"]')).toHaveCount(1);
  await expect.poll(() => videoTime(page)).toBeGreaterThan(before);
  const mini = await page.locator("iframe").boundingBox();
  expect(mini!.width).toBeGreaterThanOrEqual(200);
  expect(mini!.height).toBeGreaterThanOrEqual(200);

  await player(page).getByRole("button", { name: "Tạm dừng" }).click();
  await expect(player(page).getByRole("button", { name: "Phát", exact: true })).toBeVisible();

  // Next in the queue, then back to the full page.
  await player(page).getByRole("button", { name: "Bài tiếp theo" }).click();
  await expect(player(page).getByText("Video B")).toBeVisible();
  await player(page).getByRole("link", { name: "Mở trang xem" }).click();
  await expect(page).toHaveURL(new RegExp(`/watch/${B}$`));
  await expect(page.locator('iframe[data-mark="same"]')).toHaveCount(1);
  await expect(page.locator("iframe")).toHaveCount(1);

  // On the watch page the URL follows the queue, and Back returns.
  await page.getByRole("button", { name: "Bài trước" }).click();
  await expect(page).toHaveURL(new RegExp(`/watch/${A}$`));
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/watch/${B}$`));
  await page.waitForTimeout(1000); // it must stay there
  await expect(page).toHaveURL(new RegExp(`/watch/${B}$`));

  await page.goto("/history");
  await expect(page.getByRole("link", { name: "Video A" })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0); // a reload never starts playback
});

test("one wheel notch over the player moves Shorts on by one video", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones swipe instead");
  const items = [A, B, "jNQXAC9IVRw"].map((id) => ({
    ...track(id, `Video ${id}`),
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    description: "",
  }));
  await page.route("**/api/youtube/shorts?*", (route) => route.fulfill({ json: { items } }));
  await page.goto("/shorts");
  await expect.poll(() => videoTime(page), { timeout: 30_000 }).toBeGreaterThan(0);

  const frame = page.locator("iframe");
  const place = (await frame.boundingBox())!;
  const slide = (id: string) => page.locator(`[data-video="${id}"]`);
  await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2);
  for (const [notch, id] of [[100, B], [100, "jNQXAC9IVRw"], [-100, B]] as const) {
    await page.mouse.wheel(0, notch);
    await expect(slide(id)).toBeInViewport({ ratio: 0.95 });
    await expect.poll(async () => (await frame.boundingBox())!.y).toBeCloseTo(place.y, 0);
    await page.waitForTimeout(500); // the next notch is a new gesture
  }
  await expect(frame).toHaveCount(1);
});

test("a phone plays on after coming back, unless the listener paused", async ({ page, isMobile }) => {
  test.skip(!isMobile, "computers do not pause hidden pages");
  test.slow();
  // Only imitates the page side; what a real phone allows has to be tried on one.
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  const video = page.frameLocator('iframe[src*="youtube.com/embed"]').locator("video");
  const pause = () => video.evaluate((element: HTMLVideoElement) => element.pause());
  const paused = () => video.evaluate((element: HTMLVideoElement) => element.paused);

  await page.goto(`/watch/${A}`);
  await expect.poll(() => videoTime(page), { timeout: 30_000 }).toBeGreaterThan(1);
  await setHidden(true);
  await pause();
  await page.waitForTimeout(1_500);
  expect(await paused()).toBe(true); // nothing plays while the page is hidden
  await setHidden(false);
  await expect.poll(paused).toBe(false);

  await setHidden(true);
  await page.waitForTimeout(5_500); // from here on a pause is the listener's own
  await pause();
  await page.waitForTimeout(500);
  await setHidden(false);
  await page.waitForTimeout(1_500);
  expect(await paused()).toBe(true);
});

test("the dark screen keeps the same player running", async ({ page, isMobile }) => {
  test.slow();
  await seedQueue(page);
  // As from the details below the video, which need an API key.
  await page.goto(`/watch/${A}`);
  await expect.poll(() => videoTime(page), { timeout: 30_000 }).toBeGreaterThan(1);
  await page.locator("iframe").evaluate((frame) => (frame.dataset.mark = "same"));
  await page.getByRole("link", { name: "Âm nhạc", exact: true }).first().click();
  await player(page).getByRole("link", { name: "Màn hình tối" }).click();
  await expect(page).toHaveURL(/\/listen$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Video A");
  await expect(page.locator('iframe[data-mark="same"]')).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    await page.setViewportSize({ width: 780, height: 360 });
    await expect(page.locator("iframe")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Thoát màn hình tối" })).toBeInViewport({ ratio: 1 });
  }
  const box = await page.locator("iframe").boundingBox();
  expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(200);

  await page.getByRole("button", { name: "Bài tiếp theo" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Video B");
  await expect(page).toHaveURL(/\/listen$/);
  await page.getByRole("link", { name: "Thoát màn hình tối" }).click();
  await expect(page).toHaveURL(new RegExp(`/watch/${B}$`));
  await expect(page.locator('iframe[data-mark="same"]')).toHaveCount(1);
});

test("explains why a video cannot be played", async ({ page }) => {
  await page.goto("/watch/00000000000");
  await expect(page.locator("main").getByRole("alert")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Mở trên YouTube" })).toBeVisible();
});

test("closing the mini player removes the iframe", async ({ page }) => {
  await seedQueue(page);
  await page.goto(`/watch/${A}`);
  await expect.poll(() => videoTime(page), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Âm nhạc" }).locator("visible=true").first().click();
  await player(page).getByRole("button", { name: "Đóng trình phát" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});
