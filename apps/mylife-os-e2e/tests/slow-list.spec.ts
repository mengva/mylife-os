import type { Page } from "@playwright/test"
import { TRPC_PREFIX } from "../src/settings"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

/** Keeps back the first answer that holds this list, which is from before anything was saved. */
async function holdFirstList(page: Page, procedure: string) {
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  let first = true
  await page.route(
    (url) => url.pathname.startsWith(TRPC_PREFIX) && url.pathname.includes(procedure),
    async (route) => {
      if (!first) return route.continue()
      first = false
      const response = await route.fetch()
      await released
      // The app may have dropped this request in the meantime.
      await route.fulfill({ response }).catch(() => undefined)
    }
  )
  return release
}

/** Waits for the answer of a save, and for the app to have acted on it: only then is the held list outdated. */
async function save(page: Page, procedure: RegExp) {
  const saved = page.waitForResponse(procedure)
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click()
  await (await saved).finished()
  await page.waitForTimeout(500)
}

test("an activity saved before the list is loaded is shown", async ({ page }) => {
  const release = await holdFirstList(page, "app.dailyLife.activities.list")
  await page.goto("/daily-life/activities")
  await page.getByRole("button", { name: "New activity" }).click()
  const form = page.getByRole("dialog")
  await form.locator('input[name="title"]').fill("Morning run")
  await save(page, /activities\.create/)
  release()
  await expect(page.getByRole("heading", { name: "Morning run" })).toBeVisible()
  await expect(form).toBeHidden()
})

test("a savings goal saved before the list is loaded is shown", async ({ page }) => {
  const release = await holdFirstList(page, "app.finance.savings.list")
  await page.goto("/finance/savings")
  await page.getByRole("main").getByRole("button", { name: "New savings goal" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#sg-title").fill("Laptop")
  await form.locator("#sg-target").fill("1000000")
  await save(page, /savings\.create/)
  release()
  await expect(page.getByRole("heading", { name: "Laptop", exact: true })).toBeVisible()
  await expect(form).toBeHidden()
})
