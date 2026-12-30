import type { Page } from "@playwright/test"
import { confirmDelete } from "./helpers/finance"
import { breakRequests, emptyList } from "./helpers/network"
import { expect, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

test("an activity is planned, done, changed, deleted and restored", async ({ page }) => {
  const activity = (title: string) => page.getByRole("article").filter({ has: page.getByRole("heading", { name: title }) })
  await page.goto("/daily-life/activities")
  await page.getByRole("button", { name: "New activity" }).click()
  const form = page.getByRole("dialog")
  await form.locator('input[name="title"]').fill("Morning run")
  await form.locator('input[name="location"]').fill("Riverside")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(activity("Morning run")).toContainText("Riverside")

  await activity("Morning run").getByRole("button", { name: "Mark as done" }).click()
  await expect(page.getByText("1 of 1 done")).toBeVisible()
  await activity("Morning run").getByRole("button", { name: "Edit" }).click()
  await form.locator('input[name="title"]').fill("Evening run")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()

  await page.reload()
  await expect(activity("Evening run").getByRole("button", { name: "Mark as done" })).toHaveAttribute("aria-pressed", "true")

  await activity("Evening run").getByRole("button", { name: "Edit" }).click()
  await form.getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(form).toBeHidden()
  await expect(activity("Evening run")).toHaveCount(0)
  await restoreFromTrash(page, "Evening run")
  await page.goto("/daily-life/activities")
  await expect(activity("Evening run")).toContainText("Riverside")
})

test("a journal entry is written, found again, deleted and restored", async ({ page }) => {
  const title = page.locator('input[name="title"]')
  const content = page.locator('textarea[name="content"]')
  await page.goto("/daily-life/journal")
  await expect(page.getByText("No entry for this day yet")).toBeVisible()
  await title.fill("A good day")
  await content.fill("We ate noodles by the river.")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Editing entry")).toBeVisible()

  await page.reload()
  await expect(title).toHaveValue("A good day")
  await expect(content).toHaveValue("We ate noodles by the river.")

  await page.getByRole("main").getByRole("button", { name: "Delete", exact: true }).click()
  await confirmDelete(page)
  await expect(page.getByText("No entry for this day yet")).toBeVisible()
  await expect(content).toHaveValue("")
  await restoreFromTrash(page, "A good day")
  await page.goto("/daily-life/journal")
  await expect(content).toHaveValue("We ate noodles by the river.")
})

test("several moods are picked for one day, up to five, and are there after saving and restoring", async ({ page }) => {
  const mood = (name: string) => page.getByRole("main").getByRole("button", { name, exact: true })
  const full = page.getByText("You picked 5 emoji")
  const picked = ["Rolling on floor laughing", "Winking face", "Clown face", "Ghost", "Alien"]
  await page.goto("/daily-life/journal")
  await page.locator('textarea[name="content"]').fill("A mixed day.")
  for (const name of picked) await mood(name).click()
  for (const name of picked) await expect(mood(name)).toHaveAttribute("aria-pressed", "true")
  await expect(full).toBeVisible()
  await expect(mood("Beaming face")).toBeDisabled()

  await mood("Alien").click()
  await expect(mood("Alien")).toHaveAttribute("aria-pressed", "false")
  await expect(full).toHaveCount(0)
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Editing entry")).toBeVisible()

  const expectSaved = async () => {
    for (const name of picked.slice(0, 4)) await expect(mood(name)).toHaveAttribute("aria-pressed", "true")
    await expect(mood("Alien")).toHaveAttribute("aria-pressed", "false")
    await expect(page.getByRole("main").getByRole("button", { name: /🤣\s*\+3/ })).toBeVisible()
    await expect(page.getByText("😉🤡👻")).toBeVisible()
  }
  await page.reload()
  await expectSaved()
  await page.getByRole("main").getByRole("button", { name: "Delete", exact: true }).click()
  await confirmDelete(page)
  await expect(mood("Ghost")).toHaveAttribute("aria-pressed", "false")
  await restoreFromTrash(page, "A mixed day.")
  await page.goto("/daily-life/journal")
  await expectSaved()
})

const writeEntry = async (page: Page, text: string) => {
  await page.goto("/daily-life/journal")
  await page.locator('textarea[name="content"]').fill(text)
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Editing entry")).toBeVisible()
}

test("a journal day that cannot be loaded offers no empty form, and is there after trying again", async ({ page }) => {
  const content = page.locator('textarea[name="content"]')
  await writeEntry(page, "Written before.")
  // Also the list: when it is answered by itself, the entry in it is shown instead of the error.
  const repair = await breakRequests(page, "dailyLife.journal.")
  await page.reload()
  await expect(page.getByText("Could not load this day.")).toBeVisible()
  await expect(content).toHaveCount(0)

  repair()
  await page.getByRole("button", { name: "Try again" }).last().click()
  await expect(content).toHaveValue("Written before.")
  await expect(page.getByText("Could not load")).toHaveCount(0)
})

test("a journal entry that is too old for the list is opened, not replaced", async ({ page }) => {
  await writeEntry(page, "Written long ago.")
  await emptyList(page, "app.dailyLife.journal.list")
  await page.reload()
  await expect(page.getByText("No entries found")).toBeVisible()
  await expect(page.locator('textarea[name="content"]')).toHaveValue("Written long ago.")
  await expect(page.getByText("Editing entry")).toBeVisible()
})

test("the journal asks before another day replaces what is not saved", async ({ page }) => {
  const content = page.locator('textarea[name="content"]')
  const question = page.getByRole("dialog", { name: "Leave without saving?" })
  const today = new Intl.DateTimeFormat("en", { timeZone: "Asia/Vientiane", day: "numeric" }).format(new Date())
  const otherDay = page.getByRole("main").getByRole("button", { name: today === "15" ? "16" : "15", exact: true })
  await page.goto("/daily-life/journal")
  await content.fill("Not saved yet.")

  await otherDay.click()
  await question.getByRole("button", { name: "Keep writing" }).click()
  await expect(question).toBeHidden()
  await expect(content).toHaveValue("Not saved yet.")

  await otherDay.click()
  await question.getByRole("button", { name: "Leave without saving" }).click()
  await expect(content).toHaveValue("")
  // Nothing is written now, so nothing is asked.
  await page.getByRole("button", { name: "Write today" }).click()
  await expect(question).toBeHidden()
  await expect(content).toHaveValue("")
})
