import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

test.use({ withoutGreetings: false })

test("the mood question is asked on the dashboard only, and its answer is saved", async ({ page }) => {
  await register(page, newUser())
  const question = page.getByRole("status").getByText("How is your day, Noy?")
  // A greeting and a meal reminder can come first; they close by themselves after 6 seconds each.
  await expect(question).toBeVisible({ timeout: 30_000 })

  // Through the menu: the greetings are over, so the question would be next on the other page too.
  await page.getByRole("link", { name: "Reports" }).click()
  await expect(page).toHaveURL(/\/reports$/)
  await expect(question).toBeHidden()
  await page.getByRole("link", { name: "Dashboard" }).first().click()
  await expect(question).toBeVisible()

  const saved = page.waitForResponse(/journal\.saveMood/)
  await page.getByRole("status").getByRole("button", { name: "Calm" }).click()
  await expect(question).toBeHidden()
  // Not looked up in the journal: before 5 in the morning the answer still counts for the day before.
  expect((await saved).ok()).toBe(true)
})
