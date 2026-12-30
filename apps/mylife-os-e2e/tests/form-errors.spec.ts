import type { Locator } from "@playwright/test"
import { createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// A screen reader says the error or the hint of a field when that field is reached. For that, the text has to be
// linked to the field, and a field with an error has to be marked as wrong.

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

/** These fields are wrong, each one with its own message, and no other message is shown. */
async function expectErrors(form: Locator, errors: [field: Locator, message: string][]): Promise<void> {
  for (const [field, message] of errors) {
    await expect(field).toHaveAccessibleDescription(message)
    await expect(field).toHaveAttribute("aria-invalid", "true")
  }
  await expect(form.getByRole("alert")).toHaveCount(new Set(errors.map(([, message]) => message)).size)
}

async function expectNoError(field: Locator, hint = ""): Promise<void> {
  await expect(field).not.toHaveAttribute("aria-invalid", "true")
  await expect(field).toHaveAccessibleDescription(hint)
}

test("each error of a transfer belongs to its field, and leaves it when the field is right", async ({ page }) => {
  await createAccount(page, { name: "Cash", opening: 1000 })
  await createAccount(page, { name: "Bank", opening: 1000 })
  await page.getByRole("main").getByRole("button", { name: "Transfer", exact: true }).click()
  const form = page.getByRole("dialog")
  const field = (name: string) => form.locator(`#tr-${name}`)
  await field("amount").fill("0")
  await field("date").fill("")
  await field("note").fill("x".repeat(5000))
  const save = form.locator('button[type="submit"]')
  await save.click()
  await expectErrors(form, [
    [field("amount"), "Transfer amount must be greater than 0"],
    [field("date"), "Date is required"],
    [field("note"), "Note is too long"],
  ])

  await field("note").fill("Rent")
  await expectNoError(field("note"))
  await field("to").selectOption({ label: await field("from").locator("option:checked").innerText() })
  await save.click()
  await expect(field("to")).toHaveAttribute("aria-invalid", "true")
  await expect(field("to")).toHaveAccessibleDescription(/.+/)
})

test("the fields of a song have their hint, and their error in its place", async ({ page }) => {
  await page.goto("/music/songs")
  await page.getByRole("main").getByRole("button", { name: "Write a song" }).first().click()
  const form = page.getByRole("dialog")
  await expectNoError(form.locator("#song-folder"), "A song is in one folder at most.")
  await expectNoError(form.locator("#song-style-0"), "Genre, mood, tempo or instruments, in your own words. Add a box for each style.")
  const lyrics = form.locator("#song-lyrics")
  await expectNoError(lyrics, "Changed lyrics are saved as a new version; earlier versions are kept.")

  await form.getByRole("button", { name: "Save", exact: true }).click()
  await expectErrors(form, [
    [form.locator("#song-title"), "Song name is required"],
    [lyrics, "Lyrics is required"],
  ])

  await form.getByRole("button", { name: "New folder" }).click()
  const folder = form.getByLabel("Folder name")
  await folder.press("Enter")
  await expect(folder).toHaveAccessibleDescription("Folder name is required")
  await expect(folder).toHaveAttribute("aria-invalid", "true")
})

test("the errors of a goal belong to their fields", async ({ page }) => {
  await page.goto("/personal-growth/goals")
  await page.getByRole("button", { name: "New goal" }).click()
  const form = page.getByRole("dialog")
  const save = form.getByRole("button", { name: "Save" })
  await save.click()
  await expectErrors(form, [[form.locator("#g-title"), "Goal title is required"]])
  await form.locator("#g-title").fill("Learn to swim")
  await form.locator("#g-start").fill("2026-02-01")
  await form.locator("#g-target").fill("2026-01-01")
  await save.click()
  await expectErrors(form, [[form.locator("#g-target"), "The start date must be on or before the target date"]])
  await expectNoError(form.locator("#g-title"))
})

test("a search for a friend, and the dates of the dashboard and the history, have their error too", async ({ page }) => {
  const main = page.getByRole("main")
  await page.goto("/chat/friends")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  const search = page.getByPlaceholder("Email or phone number")
  await expect(search).toHaveAccessibleDescription(/.+/)
  await expect(search).toHaveAttribute("aria-invalid", "true")

  await page.goto("/dashboard")
  await page.locator("#dashboard-startDate").fill("2026/13/01")
  await main.getByRole("button", { name: "Apply" }).click()
  await expect(page.locator("#dashboard-startDate")).toHaveAccessibleDescription(/date/i)
  await expect(page.locator("#dashboard-startDate")).toHaveAttribute("aria-invalid", "true")
  await expectNoError(page.locator("#dashboard-endDate"))

  await page.goto("/settings/activity-history")
  const dates = main.locator('input[type="date"]')
  await dates.first().fill("2026-02-01")
  await dates.last().fill("2026-01-01")
  await expect(dates.last()).toHaveAccessibleDescription("The start date must be on or before the end date.")
})

test("a preference has its example as a hint", async ({ page }) => {
  await page.goto("/settings/preferences")
  await expect(page.locator("#pref-date-format")).toHaveAccessibleDescription(/\d/)
})
