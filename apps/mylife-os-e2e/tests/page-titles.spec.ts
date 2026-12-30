import type { Page } from "@playwright/test"
import { menuLink, openMenuGroup } from "./helpers/menu"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// That each page has a title of its own is checked in pages.spec.ts.

/** What Next.js tells a screen reader when another page opens. */
const announcement = (page: Page) => page.locator("next-route-announcer [aria-live]")

test("the title follows the page and the language, and a screen reader hears it", async ({ page }) => {
  await register(page, newUser())
  await expect(page).toHaveTitle("Dashboard · myLife OS")

  await openMenuGroup(page, "Finance")
  await menuLink(page, "Accounts").click()
  await expect(page).toHaveTitle("Accounts · myLife OS")
  await expect(announcement(page)).toHaveText("Accounts · myLife OS")
  await menuLink(page, "Budgets").click()
  await expect(page).toHaveTitle("Budgets · myLife OS")
  await expect(announcement(page)).toHaveText("Budgets · myLife OS")
  await page.goBack()
  await expect(page).toHaveTitle("Accounts · myLife OS")

  await page.locator("header button").filter({ has: page.locator("[lang]") }).click()
  await page.getByRole("menuitem").filter({ has: page.locator('[lang="lo"]') }).click()
  await expect(page).toHaveTitle("ບັນຊີ · myLife OS")
  await page.reload()
  await expect(page).toHaveTitle("ບັນຊີ · myLife OS")
})
