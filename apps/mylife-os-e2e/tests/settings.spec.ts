import { readFile } from "node:fs/promises"
import type { Page } from "@playwright/test"
import { accountCard, createAccount } from "./helpers/finance"
import { TALL_RECEIPT } from "./helpers/receipt-image"
import { expect, test } from "./helpers/test"
import { newUser, register, type User } from "./helpers/users"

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
  await choose(page, "#pref-locale", "English")
  await page.getByRole("radio", { name: "Light" }).click()
  await page.getByRole("button", { name: "Save preferences" }).click()
  await expect(page.getByText("Preferences saved.")).toBeVisible()

  await page.getByRole("radio", { name: "Dark" }).click()
  await expect(html).toHaveClass(/\bdark\b/)
  await page.getByRole("button", { name: "Discard changes" }).click()
  await expect(html).not.toHaveClass(/\bdark\b/)
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked()
})

test("the default currency is filled in for a new account", async ({ page }) => {
  await page.goto("/settings/preferences")
  await choose(page, "#pref-locale", "English")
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
