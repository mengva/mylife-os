import type { Page } from "@playwright/test"
import { WEB_URL } from "../src/settings"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

const main = (page: Page) => page.getByRole("main")
/** Where the keyboard is: in this part of the page, or not. */
const hasFocus = (page: Page, selector: string) =>
  page.evaluate((part) => !!document.activeElement?.closest(part), selector)

test("the first Tab leads past the menu to the page, in every language", async ({ page, context }) => {
  await page.setViewportSize({ width: 900, height: 420 })
  for (const [language, name] of [["en", "Skip to content"], ["lo", "ຂ້າມໄປທີ່ເນື້ອຫາ"], ["th", "ข้ามไปยังเนื้อหา"], ["zh", "跳到内容"]] as const) {
    await context.addCookies([{ name: "NEXT_LOCALE", value: language, url: WEB_URL }])
    await page.goto("/finance/accounts")
    const skip = page.getByRole("link", { name, exact: true })
    await expect(main(page).getByRole("button").first()).toBeVisible()
    // Nobody sees it before the keyboard is on it.
    expect((await skip.boundingBox())!.width).toBeLessThanOrEqual(1)

    await page.keyboard.press("Tab")
    await expect(skip).toBeFocused()
    expect((await skip.boundingBox())!.width).toBeGreaterThan(50)
    await page.keyboard.press("Enter")
    await expect(main(page)).toBeFocused()
    // The page may scroll now, but its title does not end up behind the bar at the top.
    const [bar, title] = await Promise.all([page.locator("header").first().boundingBox(), main(page).locator("h1").boundingBox()])
    expect(title!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height)
    await page.keyboard.press("Tab")
    expect(await hasFocus(page, "main button, main a")).toBe(true)
    expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe("/finance/accounts")
  }
})

test("the menu of a phone keeps the keyboard until it closes, and gives it back", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto("/finance/accounts")
  const button = page.getByRole("button", { name: "Open navigation" })
  const menu = page.getByRole("dialog", { name: "Main navigation" })
  await button.focus()
  await page.keyboard.press("Enter")
  await expect(menu).toBeVisible()
  await expect(menu.getByRole("link", { name: "Accounts", exact: true })).toBeVisible()

  // More steps than the menu has: a page behind it would be reached.
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press("Tab")
    // At its end the browser itself is next, and nothing in the page has the focus.
    expect(await hasFocus(page, '[role="dialog"]') || !(await hasFocus(page, "main, header"))).toBe(true)
  }
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()

  // A click beside the menu closes it too.
  await button.click()
  await page.mouse.click(350, 400)
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()

  await button.click()
  await menu.getByRole("link", { name: "Categories", exact: true }).click()
  await expect(page).toHaveURL(/\/finance\/categories$/)
  await expect(menu).toBeHidden()
  await page.getByRole("button", { name: "New category" }).first().click()
  await expect(page.getByRole("dialog")).toBeVisible()
})

test("a phone that is turned while its menu is open can still be used", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto("/finance/accounts")
  await page.getByRole("button", { name: "Open navigation" }).click()
  await expect(page.getByRole("dialog", { name: "Main navigation" })).toBeVisible()
  await page.setViewportSize({ width: 1024, height: 700 })
  await main(page).getByRole("button", { name: "New account" }).first().click()
  await expect(page.locator("#acc-name")).toBeVisible()
})
