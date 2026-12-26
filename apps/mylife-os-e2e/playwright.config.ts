import { defineConfig, devices } from "@playwright/test"
import { API_URL, FAKES_URL, WEB_URL } from "./src/settings"

const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  // One at a time: every test shares the rate limits of one address (see tests/helpers/test.ts).
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  timeout: 60_000,
  // Longer than the web app needs to repeat a request that failed (after 1, 2 and 4 seconds).
  expect: { timeout: 15_000 },
  reporter: isCI ? [["github"], ["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: WEB_URL,
    locale: "en-US",
    timezoneId: "Asia/Vientiane",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  // The Chrome that is already installed (also on GitHub's runners): no browser is downloaded.
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  // Started in this order. A port that is already in use is an error, never reused:
  // the tests must not talk to a server they did not start.
  webServer: [
    { command: "bun --no-env-file src/start-fakes.ts", url: `${FAKES_URL}/health`, reuseExistingServer: false, stdout: "pipe" },
    { command: "bun --no-env-file src/start-api.ts", url: `${API_URL}/ready`, reuseExistingServer: false },
    { command: "bun --no-env-file src/start-web.ts", url: `${WEB_URL}/login`, reuseExistingServer: false },
  ],
})
