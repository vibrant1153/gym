import fs from "node:fs";
import { chromium, defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;
const hasBundledChromium = fs.existsSync(chromium.executablePath());
const browserChannel = hasBundledChromium
  ? undefined
  : fs.existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe")
    ? "chrome"
    : fs.existsSync("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe")
      ? "msedge"
      : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium-desktop",
      use: {
        ...devices["Desktop Chrome"],
        ...(browserChannel ? { channel: browserChannel } : {}),
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "chromium-tablet",
      use: {
        ...devices["Desktop Chrome"],
        ...(browserChannel ? { channel: browserChannel } : {}),
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: "chromium-mobile",
      use: {
        ...devices["Pixel 7"],
        ...(browserChannel ? { channel: browserChannel } : {}),
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  ...(process.env.PLAYWRIGHT_SKIP_WEBSERVER === "1"
    ? {}
    : {
        webServer: {
          command: `node node_modules/next/dist/bin/next start --port ${port}`,
          url: baseURL,
          reuseExistingServer: false,
          timeout: 60_000,
        },
      }),
});
