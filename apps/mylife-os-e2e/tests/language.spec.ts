import type { Page } from "@playwright/test"
import { expect, test } from "./helpers/test"
import { newUser, register, signOut } from "./helpers/users"

const html = (page: Page) => page.locator("html")

/** Chooses a language in the menu at the top. */
async function choose(page: Page, language: string): Promise<void> {
  await page.locator("button").filter({ has: page.locator("[lang]") }).first().click()
  await page.getByRole("menuitem").filter({ has: page.locator(`[lang="${language}"]`) }).click()
  await expect(html(page)).toHaveAttribute("lang", language)
}

/** What closing the browser does: cookies without an end date are gone, everything else stays. */
async function closeAndOpenBrowser(page: Page, path: string): Promise<void> {
  await page.waitForLoadState("networkidle")
  const kept = (await page.context().cookies()).filter((cookie) => cookie.expires !== -1)
  await page.goto("about:blank")
  await page.context().clearCookies()
  await page.context().addCookies(kept)
  await page.goto(path)
}

test("the chosen language is still there after the browser was closed, signed in or not", async ({ page }) => {
  await page.goto("/login")
  await choose(page, "lo")
  await page.goto("/register")
  await closeAndOpenBrowser(page, "/login")
  await expect.soft(html(page)).toHaveAttribute("lang", "lo")

  await choose(page, "en")
  const user = newUser()
  await register(page, user)
  await signOut(page)
  await page.locator('input[name="email"]').fill(user.email)
  await page.locator('input[name="password"]').fill(user.password)
  await page.getByRole("checkbox").check()
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await choose(page, "th")
  await page.goto("/finance/accounts")
  await closeAndOpenBrowser(page, "/finance/accounts")
  await expect(page).toHaveURL(/\/finance\/accounts$/)
  await expect(html(page)).toHaveAttribute("lang", "th")
})

test("an address with a language saves it, also for after the browser was closed", async ({ page }) => {
  await page.goto("/lo/login")
  await expect(page).toHaveURL(/3101\/login$/)
  await expect(html(page)).toHaveAttribute("lang", "lo")
  await closeAndOpenBrowser(page, "/login")
  await expect(html(page)).toHaveAttribute("lang", "lo")
})

test("a page that was asked for in the earlier language does not bring it back", async ({ page }) => {
  await page.goto("/login")
  await page.waitForLoadState("networkidle")
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  let hasAnswer = false
  await page.route("**/reset-password?late", async (route) => {
    const response = await route.fetch()
    hasAnswer = true
    await released
    await route.fulfill({ response })
  })
  // As the app loads the page behind a link, before it is clicked.
  const late = page.evaluate(() => fetch("/reset-password?late").then((answer) => answer.text()).then(() => "arrived"))
  await expect.poll(() => hasAnswer).toBe(true)
  await choose(page, "lo")
  release()
  expect(await late).toBe("arrived")
  await page.reload()
  await expect(html(page)).toHaveAttribute("lang", "lo")
})
