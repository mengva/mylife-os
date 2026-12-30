import { readFile } from "node:fs/promises"
import type { Page } from "@playwright/test"
import { accountCard, createAccount } from "./helpers/finance"
import { breakRequests } from "./helpers/network"
import { TALL_RECEIPT } from "./helpers/receipt-image"
import { expect, test } from "./helpers/test"
import { countMails, newUser, readCode, register, signOut, submitSignIn, type User } from "./helpers/users"

// Preferences, profile, activity history and backup. Devices and the password: account.spec.ts. Trash: most delete tests.

let user: User

test.beforeEach(async ({ page }) => {
  user = newUser()
  await register(page, user)
})

const choose = async (page: Page, field: string, option: string) => {
  await page.locator(field).click()
  await page.getByRole("option", { name: option }).click()
}

test("the saved language and theme are used on every page, also after a reload", async ({ page }) => {
  await page.goto("/settings/preferences")
  await choose(page, "#pref-locale", "ລາວ (Lao)")
  await page.getByRole("radio", { name: "Dark" }).click()
  await page.getByRole("button", { name: "Save preferences" }).click()
  const html = page.locator("html")
  await expect(html).toHaveAttribute("lang", "lo")
  await expect(page.getByRole("main").locator("h1")).toHaveText(/[\u0E80-\u0EFF]/)

  await page.goto("/finance/accounts")
  await expect(html).toHaveAttribute("lang", "lo")
  await expect(html).toHaveClass(/\bdark\b/)
  await expect(page.getByRole("main").locator("h1")).toHaveText(/[\u0E80-\u0EFF]/)
})

test("a theme is only shown until it is saved, and can be discarded", async ({ page }) => {
  await page.goto("/settings/preferences")
  const html = page.locator("html")
  await page.getByRole("radio", { name: "Light" }).click()
  await page.getByRole("button", { name: "Save preferences" }).click()
  await expect(page.getByText("Preferences saved.")).toBeVisible()

  await page.getByRole("radio", { name: "Dark" }).click()
  await expect(html).toHaveClass(/\bdark\b/)
  await page.getByRole("button", { name: "Discard changes" }).click()
  await expect(html).not.toHaveClass(/\bdark\b/)
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked()
})

test("saving another preference keeps the language and the theme in use, also when they were changed at the top", async ({ page }) => {
  const html = page.locator("html")
  const save = page.locator("main button[type=submit]")
  const saveAll = async () => {
    const answer = page.waitForResponse((response) => response.url().includes("preferences.update"))
    await save.click()
    expect((await answer).ok()).toBe(true)
    // The form is filled again: there is nothing left to save.
    await expect(save).toBeDisabled()
  }
  // Nothing is saved yet. The app is in English and dark here; the defaults are Lao and the theme of the device.
  await page.goto("/settings/preferences")
  await choose(page, "#pref-week-start", "Sunday")
  await saveAll()
  await page.reload()
  await expect(html).toHaveAttribute("lang", "en")
  await expect(html).toHaveClass(/\bdark\b/)

  // Now English and dark are saved. The form follows a change at the top, and keeps what was chosen in it.
  await choose(page, "#pref-week-start", "Saturday")
  await page.locator("header").getByRole("button", { name: /: Dark$/ }).click()
  await page.getByRole("menuitem", { name: "Light" }).click()
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked()
  await page.getByRole("button", { name: "Language: English" }).click()
  await page.getByRole("menuitem", { name: "ไทย" }).click()
  await expect(html).toHaveAttribute("lang", "th")
  await expect(page.locator("#pref-locale")).toContainText("ไทย")
  await expect(page.locator("#pref-week-start")).toContainText("วันเสาร์")
  await saveAll()
  await page.reload()
  await expect(html).toHaveAttribute("lang", "th")
  await expect(html).toHaveClass(/\blight\b/)
  await expect(page.locator("#pref-week-start")).toContainText("วันเสาร์")
})

const saveThaiAndLight = async (page: Page) => {
  await page.goto("/settings/preferences")
  await choose(page, "#pref-locale", "ไทย (Thai)")
  await page.getByRole("radio", { name: "Light" }).click()
  await page.getByRole("button", { name: "Save preferences" }).click()
  await expect(page.locator("html")).toHaveAttribute("lang", "th")
}

const signInOnNewDevice = async (page: Page) => {
  const mails = await countMails(user.email)
  await submitSignIn(page, user.email, user.password)
  await expect(page).toHaveURL(/\/login-otp/)
  // The form sends itself when the code is complete.
  await page.getByLabel("6-digit verification code").last().fill(await readCode(user.email, mails))
  await expect(page).toHaveURL(/\/dashboard$/)
}

test("a new device uses the saved language and theme from the first page", async ({ page, newBrowser }) => {
  await saveThaiAndLight(page)
  const other = await newBrowser()
  await other.goto("/login")
  const html = other.locator("html")
  await expect(html).toHaveAttribute("lang", "en")
  await expect(html).toHaveClass(/\bdark\b/)

  await signInOnNewDevice(other)
  await expect(html).toHaveAttribute("lang", "th")
  await expect(html).toHaveClass(/\blight\b/)
  await other.goto("/settings/preferences")
  await expect(html).toHaveAttribute("lang", "th")
  await expect(html).toHaveClass(/\blight\b/)
  await expect(other.locator("#pref-locale")).toContainText("ไทย")
})

test("signing in again keeps what was chosen at the top, until somebody else used the browser", async ({ page }) => {
  const html = page.locator("html")
  await saveThaiAndLight(page)
  await page.getByRole("button", { name: /: ไทย$/ }).click()
  await page.getByRole("menuitem", { name: "English" }).click()
  await page.locator("header").getByRole("button", { name: /: Light$/ }).click()
  await page.getByRole("menuitem", { name: "Dark" }).click()
  await signOut(page)
  await submitSignIn(page, user.email, user.password)
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole("button", { name: "Open profile menu" })).toBeVisible()
  await expect(html).toHaveAttribute("lang", "en")
  await expect(html).toHaveClass(/\bdark\b/)

  // Somebody who has saved nothing: the browser stays as it is.
  await signOut(page)
  await register(page, newUser("Kham"))
  await expect(html).toHaveAttribute("lang", "en")
  await expect(html).toHaveClass(/\bdark\b/)

  await signOut(page)
  await submitSignIn(page, user.email, user.password)
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(html).toHaveAttribute("lang", "th")
  await expect(html).toHaveClass(/\blight\b/)
})

test("signing in works when the saved language and theme cannot be loaded", async ({ page, newBrowser }) => {
  await saveThaiAndLight(page)
  const other = await newBrowser()
  const allow = await breakRequests(other, "preferences.get")
  await signInOnNewDevice(other)
  allow()
  await expect(other.getByRole("button", { name: "Open profile menu" })).toBeVisible()
  await expect(other.locator("html")).toHaveAttribute("lang", "en")
  await expect(other.locator("html")).toHaveClass(/\bdark\b/)
})

test("the default currency is filled in for a new account", async ({ page }) => {
  await page.goto("/settings/preferences")
  await choose(page, "#pref-currency", "THB · Thai baht")
  await page.getByRole("button", { name: "Save preferences" }).click()
  await expect(page.getByText("Preferences saved.")).toBeVisible()

  await page.goto("/finance/accounts")
  await page.getByRole("main").getByRole("button", { name: "New account" }).first().click()
  await expect(page.getByRole("dialog").locator("#acc-currency")).toHaveValue("THB")
})

test("a changed profile is saved, and the history shows what it was before", async ({ page }) => {
  await page.goto("/settings/profile")
  const save = page.getByRole("button", { name: "Save changes" })
  await page.locator("#profile-firstName").fill("")
  await save.click()
  await expect(page.locator("#profile-firstName-error")).toBeVisible()

  await page.locator("#profile-firstName").fill("Bounmy")
  await page.locator("#profile-villageName").fill("Ban Naxay")
  await save.click()
  await expect(page.getByText("Profile saved.")).toBeVisible()
  await page.reload()
  await expect(page.getByRole("heading", { name: "Bounmy Tester" })).toBeVisible()
  await expect(page.locator("#profile-villageName")).toHaveValue("Ban Naxay")

  await page.goto("/settings/activity-history")
  // The registration, and this change.
  await expect(page.getByText("2 events")).toBeVisible()
  await page.getByRole("combobox", { name: "Filter by action" }).click()
  await page.getByRole("option", { name: "Update" }).click()
  await expect(page.getByText("1 event", { exact: true })).toBeVisible()
  await page.getByRole("row").filter({ hasText: "Updated profile" }).click()
  const details = page.getByRole("dialog")
  await expect(details).toContainText(new RegExp(`firstName\\s*${user.firstName}\\s*Bounmy`))
  await expect(details).toContainText("Ban Naxay")
})

test("a profile photo is saved at once, and can be removed", async ({ page }) => {
  await page.goto("/settings/profile")
  const photo = page.getByRole("main").locator("section img")
  await page.getByLabel("Change photo").setInputFiles(TALL_RECEIPT)
  await expect(page.getByText("Profile photo saved.")).toBeVisible()
  await page.reload()
  // The public address of the photo: no test loads it, because it is outside this computer.
  await expect(photo).toHaveAttribute("src", /^https:\/\/res\.cloudinary\.com\/.+\/avatars\//)

  await page.getByRole("button", { name: "Remove photo" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Remove photo" }).click()
  // The page behind an open question is hidden from `getByRole`: until it closes, the photo only seems gone.
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(photo).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole("button", { name: "Add photo" })).toBeVisible()
  await expect(photo).toHaveCount(0)
})

test("a backup has the chosen sections, and no password", async ({ page }) => {
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await expect(accountCard(page, "Wallet")).toBeVisible()
  await page.goto("/settings/backup")
  const all = page.getByRole("checkbox", { name: "Select all" })
  const download = page.getByRole("button", { name: "Download backup" })
  await all.uncheck()
  await expect(download).toBeDisabled()
  await page.getByRole("checkbox", { name: /^Finance/ }).check()
  await page.getByRole("checkbox", { name: /^Profile and preferences/ }).check()

  const started = page.waitForEvent("download")
  await download.click()
  const file = await started
  expect(file.suggestedFilename()).toMatch(/^mylife-os-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const text = await readFile(await file.path(), "utf8")
  const backup = JSON.parse(text) as { sections: Record<string, unknown> }
  expect(Object.keys(backup.sections).sort()).toEqual(["finance", "profile"])
  expect(JSON.stringify(backup.sections.finance)).toContain("Wallet")
  expect(JSON.stringify(backup.sections.profile)).toContain(user.email)
  // Not the password, and not its hash (bcrypt starts with "$2").
  expect(text).not.toContain(user.password)
  expect(text).not.toMatch(/\$2[aby]\$/)
})
