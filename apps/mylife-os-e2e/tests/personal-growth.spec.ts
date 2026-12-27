import { expect, test } from "./helpers/test"
import { acceptQuestions, restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  acceptQuestions(page)
  await register(page, newUser())
})

test("a habit is ticked today, and keeps its streak when it is deleted and restored", async ({ page }) => {
  const main = page.getByRole("main")
  await page.goto("/personal-growth/habits")
  await page.getByRole("button", { name: "New habit" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#h-name").fill("Read")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()

  // The last of the seven days is today.
  const today = main.getByRole("group", { name: /^Read/ }).getByRole("button").last()
  await expect(today).toHaveAttribute("aria-pressed", "false")
  await expect(main.getByText("0 / 1", { exact: true })).toBeVisible()
  await today.click()
  await expect(main.getByText("1 / 1", { exact: true })).toBeVisible()
  await expect(main).toContainText("1 day streak")

  await page.reload()
  await expect(today).toHaveAttribute("aria-pressed", "true")

  await main.getByRole("button", { name: "Delete habit" }).click()
  await expect(main).toContainText("No habits yet.")
  await restoreFromTrash(page, "Read")
  await page.goto("/personal-growth/habits")
  await expect(today).toHaveAttribute("aria-pressed", "true")
  await expect(main).toContainText("1 day streak")
})

test("a goal's progress is saved with its history, and survives the trash", async ({ page }) => {
  const goal = page.getByRole("main").getByRole("button", { name: /Learn to swim/ })
  const dialog = page.getByRole("dialog")
  await page.goto("/personal-growth/goals")
  await page.getByRole("button", { name: "New goal" }).click()
  await dialog.locator("#g-title").fill("Learn to swim")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog).toBeHidden()

  await goal.click()
  await expect(dialog).toContainText("No history yet")
  await dialog.locator("#g-range").fill("40")
  await dialog.getByPlaceholder("Short note (optional)").fill("First lesson")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog).toContainText("0% → 40%")
  await expect(dialog).toContainText("First lesson")

  await page.reload()
  await expect(goal).toContainText("40%")
  await goal.click()
  await dialog.getByRole("button", { name: "Delete" }).click()
  await expect(goal).toHaveCount(0)
  await restoreFromTrash(page, "Learn to swim")
  await page.goto("/personal-growth/goals")
  await goal.click()
  await expect(dialog).toContainText("0% → 40%")
})
