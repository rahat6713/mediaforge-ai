import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "*.e2e.ts",
  workers: 1,
  timeout: 30000,
  expect: { timeout: 8000 },
  forbidOnly: true,
  outputDir: "../../../test-results",
  reporter: [["list"], ["html", { open: "never", outputFolder: "../../../playwright-report" }]],
  projects: [{ name: "chromium", use: { browserName: "chromium", channel: "chromium" } }],
  use: {
    launchOptions: { chromiumSandbox: true },
    actionTimeout: 8000,
    navigationTimeout: 15000,
    viewport: { width: 1366, height: 768 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
