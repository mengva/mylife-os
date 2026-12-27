import { confirmDelete } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { acceptQuestions, restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
})

test("an activity is planned, done, changed, deleted and restored", async ({ page }) => {
  acceptQuestions(page)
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
