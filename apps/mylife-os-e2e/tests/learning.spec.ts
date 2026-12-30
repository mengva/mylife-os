import type { Page } from "@playwright/test"
import { confirmDelete, undo } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// What a person studied, how long, and the totals of it.

interface Record {
  title: string
  topic?: string
  minutes: number
}

async function logLearning(page: Page, { title, topic = "", minutes }: Record): Promise<void> {
  await page.getByRole("button", { name: "Log learning" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#l-title").fill(title)
  await form.locator("#l-topic").fill(topic)
  await form.locator("#l-minutes").fill(String(minutes))
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

/** One of the totals at the top. */
const stat = (page: Page, label: string) => page.locator("small").getByText(label, { exact: true }).locator("..").locator("b")
const title = (page: Page, text: string) => page.getByRole("main").getByText(text, { exact: true })
const topic = (page: Page, name: string) => page.getByRole("main").getByRole("button", { name, exact: true })

async function showOnlyBread(page: Page): Promise<void> {
  await topic(page, "General 1").click()
  // The full list stays until the shorter one has arrived.
  await expect(title(page, "Verbs")).toHaveCount(0)
  await expect(title(page, "Bread")).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await page.goto("/personal-growth/learning")
  await logLearning(page, { title: "Verbs", topic: "English", minutes: 60 })
  await logLearning(page, { title: "Songs in English", topic: "English", minutes: 30 })
  await logLearning(page, { title: "Bread", minutes: 30 })
})

test("the totals add up, and a topic or a search shows only its records", async ({ page }) => {
  await expect(stat(page, "Total time")).toHaveText("2h 0m")
  await expect(stat(page, "Sessions")).toHaveText("3")
  await expect(stat(page, "Avg. session")).toHaveText("40 min")
  await expect(page.getByRole("main")).toContainText("1h 30m · 75%")

  // A record without a topic is under "General".
  await showOnlyBread(page)
  await topic(page, "English 2").click()
  await page.getByRole("textbox", { name: "Search title, topic, notes…" }).fill("song")
  await expect(title(page, "Verbs")).toHaveCount(0)
  await expect(title(page, "Songs in English")).toBeVisible()
})

test("a changed record changes the totals, and a link that is not safe is refused", async ({ page }) => {
  await showOnlyBread(page)
  await page.getByRole("button", { name: "Edit learning" }).click()
  const form = page.getByRole("dialog")
  await expect(form.locator("#l-title")).toHaveValue("Bread")
  await form.locator("#l-minutes").fill("90")
  await form.locator("#l-url").fill("javascript:alert(1)")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form.getByRole("alert")).toBeVisible()
  await form.locator("#l-url").fill("https://example.test/bread")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
  await expect(stat(page, "Total time")).toHaveText("3h 0m")
  await expect(page.getByRole("link", { name: "Open resource" })).toHaveAttribute("href", "https://example.test/bread")
})

test("a deleted record leaves the totals, and Undo brings it back", async ({ page }) => {
  await showOnlyBread(page)
  await page.getByRole("main").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  // Its topic is empty now, so all records are shown again.
  await expect(title(page, "Verbs")).toBeVisible()
  await expect(title(page, "Bread")).toHaveCount(0)
  await expect(stat(page, "Total time")).toHaveText("1h 30m")
  await undo(page)
  await expect(title(page, "Bread")).toBeVisible()
  await expect(stat(page, "Total time")).toHaveText("2h 0m")
})
