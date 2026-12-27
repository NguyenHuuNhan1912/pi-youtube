import { expect, test } from "@playwright/test";

const VIDEO = "M7lc1UVf-VE";

/** Saved lists live in IndexedDB; the queue in localStorage is the way in without an API key. */
test("creates, fills, reorders and deletes a playlist on this device", async ({ page }) => {
  test.slow();
  await page.goto("/playlists");
  await page.getByRole("button", { name: "Tạo danh sách phát" }).click();
  await page.getByLabel("Tên").fill("Nhạc tập trung");
  await page.getByRole("button", { name: "Tạo", exact: true }).click();
  await page.getByRole("link", { name: "Nhạc tập trung" }).click();
  await expect(page.getByRole("heading", { name: "Danh sách này chưa có video" })).toBeVisible();

  // Fill it through the store's own saved format, then use the page as a person would.
  await page.evaluate(
    (id) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("pi-youtube");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const store = open.result.transaction("state", "readwrite").objectStore("state");
          const read = store.get("library");
          read.onsuccess = () => {
            const isText = typeof read.result === "string";
            const saved = isText ? JSON.parse(read.result) : read.result;
            const base = { channelId: "", channelTitle: "Kênh", fetchedAt: Date.now() };
            saved.state.playlists[0].tracks = [
              { ...base, id, title: "Bài một" },
              { ...base, id: "aqz-KE-bpKQ", title: "Bài hai" },
            ];
            const write = store.put(isText ? JSON.stringify(saved) : saved, "library");
            write.onsuccess = () => {
              open.result.close();
              resolve();
            };
          };
        };
      }),
    VIDEO,
  );
  await page.reload();
  const titles = page.locator("main li p a");
  await expect(titles).toHaveText(["Bài một", "Bài hai"]);

  await page.getByRole("button", { name: "Chuyển “Bài hai” lên trên" }).click();
  await expect(titles).toHaveText(["Bài hai", "Bài một"]);
  await page.reload();
  await expect(titles).toHaveText(["Bài hai", "Bài một"]);

  await page.getByRole("button", { name: "Tùy chọn cho Bài một" }).click();
  await page.getByRole("menuitem", { name: "Lưu vào Xem sau" }).click();
  await page.getByRole("button", { name: "Tùy chọn cho Bài một" }).click();
  await page.getByRole("menuitem", { name: "Xóa khỏi danh sách" }).click();
  await expect(titles).toHaveText(["Bài hai"]);

  await page.getByRole("button", { name: "Chỉnh sửa" }).click();
  await page.getByLabel("Tên").fill("Nhạc tối");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nhạc tối" })).toBeVisible();

  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xóa", exact: true }).click();
  await expect(page).toHaveURL(/\/playlists$/);
  await expect(page.getByRole("heading", { name: "Chưa có danh sách phát" })).toBeVisible();

  await page.goto("/library");
  await expect(page.getByRole("link", { name: "Bài một" })).toBeVisible();
  await page.getByRole("button", { name: "Tùy chọn cho Bài một" }).click();
  await page.getByRole("menuitem", { name: "Đánh dấu đã xem" }).click();
  await expect(page.getByText("Đã xem", { exact: true })).toBeVisible();
});

test("plays the user's own audio file and keeps it after a reload", async ({ page }) => {
  await page.goto("/music", { waitUntil: "networkidle" }); // a file chosen before hydration is ignored
  await page.locator('input[type="file"]').setInputFiles({
    name: "Bản thu.wav",
    mimeType: "audio/wav",
    buffer: silentWav(20),
  });
  await expect(page.getByText("Bản thu").first()).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Phát: Bản thu" }).click();
  await expect(page.getByRole("button", { name: "Tạm dừng: Bản thu" })).toBeVisible();
  await page.getByRole("button", { name: "Xóa: Bản thu" }).click();
  await expect(page.getByText("Bản thu")).toHaveCount(0);
});

function silentWav(seconds: number) {
  const size = 8000 * seconds;
  const buffer = Buffer.alloc(44 + size, 128);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + size, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(8000, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(size, 40);
  return buffer;
}
