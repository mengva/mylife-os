import type { Page } from "@playwright/test"
import { TRPC_PREFIX } from "../src/settings"
import { accountCard, addTransaction, createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { countMails, newUser, readCode, register, signOut } from "./helpers/users"

// Moves between pages through the menu: `page.goto` would load the app again and empty its memory.

const menuLink = (page: Page, name: string) => page.getByRole("complementary").getByRole("link", { name, exact: true })
/** The group of the page that is open is open already, and a click would close it. */
async function openMenuGroup(page: Page, name: string): Promise<void> {
  const group = page.getByRole("complementary").getByRole("button", { name, exact: true })
  if ((await group.getAttribute("aria-expanded")) !== "true") await group.click()
}

const isApiCall = (procedure: string) => (url: URL) => url.pathname.startsWith(TRPC_PREFIX) && url.pathname.includes(procedure)

test("the next person in the same tab does not see the data of the one before", async ({ page }) => {
  const next = newUser("Boun")
  await register(page, next)
  await signOut(page)

  await register(page, newUser("Anna"))
  await createAccount(page, { name: "Wallet of Anna", opening: 500_000 })
  await expect(accountCard(page, "Wallet of Anna")).toBeVisible()
  await signOut(page)

  const mails = await countMails(next.email)
  await page.locator('input[name="email"]').fill(next.email)
  await page.locator('input[name="password"]').fill(next.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/(dashboard|login-otp)$/)
  if (page.url().endsWith("/login-otp")) {
    await page.getByLabel("6-digit verification code").last().fill(await readCode(next.email, mails))
    await expect(page).toHaveURL(/\/dashboard$/)
  }

  await openMenuGroup(page, "Finance")
  await menuLink(page, "Accounts").click()
  // An empty page offers the same button twice.
  await expect(page.getByRole("main").getByRole("button", { name: "New account" })).toHaveCount(2)
  await expect(accountCard(page, "Wallet of Anna")).toHaveCount(0)
})

test("a new transaction is on the dashboard at once, also when that was open just before", async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await menuLink(page, "Dashboard").click()
  await expect(page.getByRole("main")).toContainText("1,000,000")

  await openMenuGroup(page, "Finance")
  await menuLink(page, "Transactions").click()
  await addTransaction(page, { amount: 250_000, note: "Night market" })

  await menuLink(page, "Dashboard").click()
  await expect(page.getByRole("main")).toContainText("Night market")
  await expect(page.getByRole("main")).toContainText("750,000")
})

test("a form keeps its text while the server does not answer for a moment", async ({ page }) => {
  await page.clock.install()
  await register(page, newUser())
  await page.goto("/finance/accounts")
  await page.getByRole("main").getByRole("button", { name: "New account" }).first().click()
  const name = page.getByRole("dialog").locator("#acc-name")
  await name.fill("Half written")

  let refused = 0
  await page.route(isApiCall(""), (route) => {
    if (route.request().url().includes("getSession")) refused++
    return route.fulfill({ status: 503, body: "" })
  })
  // The session is asked for again when the person comes back to the tab after a while.
  await page.clock.fastForward("02:00")
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  // Once, and 5 more times after 1, 2, 4, 8 and 8 seconds.
  for (let attempts = 1; attempts <= 6; attempts++) {
    await expect.poll(() => refused).toBeGreaterThanOrEqual(attempts)
    await page.clock.runFor(8_500)
  }
  await expect(name).toHaveValue("Half written")
})

test("a page that breaks leaves the menu, and the other pages work", async ({ page }) => {
  await register(page, newUser())
  await page.route(isApiCall("app.reports.summary"), async (route) => {
    const response = await route.fetch()
    const answers = (await response.json()) as { result: { data: { json: unknown } } }[]
    const names = new URL(route.request().url()).pathname.replace(TRPC_PREFIX, "").split(",")
    answers[names.indexOf("app.reports.summary")]!.result.data.json = { currencyCode: "LAK" }
    await route.fulfill({ response, json: answers })
  })
  await menuLink(page, "Reports").click()
  await expect(page.getByRole("main").getByRole("heading", { name: "Something went wrong" })).toBeVisible()
  await expect(page.getByRole("main")).toContainText(/ERR-[A-Z0-9]{6}/)

  await menuLink(page, "Dashboard").click()
  await expect(page.getByRole("heading", { name: "Something went wrong" })).toBeHidden()
  await expect(page).toHaveURL(/\/dashboard$/)
})

test("a menu group has a page of its own with its pages on it", async ({ page }) => {
  await register(page, newUser())
  for (const [path, link] of [["/music", "Playlists"], ["/settings", "Trash"], ["/finance", "Debts"]] as const) {
    await page.goto(path)
    await expect(page.getByRole("main").getByRole("link", { name: link })).toBeVisible()
  }
})
