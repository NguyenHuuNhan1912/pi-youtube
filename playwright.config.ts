import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** Runs against a production build: `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 6,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses installed Chrome, so no browser download is needed.
    channel: "chrome",
    actionTimeout: 10_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 820, height: 1180 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    // The suite covers the state without credentials.
    env: { YOUTUBE_API_KEY: "", GOOGLE_CLIENT_SECRET: "", SESSION_SECRET: "" },
  },
});
