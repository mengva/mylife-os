import type { Page } from "@playwright/test"
import { addTransaction, createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// The money overview and the reports only show what other pages saved.

// Each test goes through several pages, which takes a slow computer about a minute.
test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await createAccount(page, { name: "Dollars", opening: 100, currency: "USD" })
  await page.goto("/finance/transactions")
  await addTransaction(page, { type: "Income", amount: 500_000, note: "Salary" })
  await addTransaction(page, { amount: 200_000, note: "Market" })
})

const section = (page: Page, title: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) })
const card = (page: Page, label: string) => page.locator("small").getByText(label, { exact: true }).locator("..")

test("the overview adds up the accounts for each currency, and shows this month and the last transactions", async ({ page }) => {
  await page.goto("/finance/overview")
  const hero = page.locator("section").filter({ hasText: "Total balance across 2 accounts" })
  // Kip and dollars are never added together.
  await expect(hero).toContainText("₭1,300,000")
  await expect(hero).toContainText(/\$\s?100/)
  await expect(hero).toContainText(/Income\s*₭500,000/)
  await expect(hero).toContainText(/Expenses\s*₭200,000/)
  await expect(hero).toContainText(/Net\s*₭300,000/)
  await expect(card(page, "Planned income")).toContainText("No budget")
  await expect(section(page, "Recent transactions").getByRole("listitem")).toHaveCount(2)

  await page.getByRole("combobox", { name: "Currency" }).selectOption("USD")
  await expect(hero).toContainText(/Income\s*\$\s?0/)
  await expect(hero.locator("p").nth(1)).toContainText("100")
})

test("the report has the money of the chosen time and currency, and the learning of this month", async ({ page }) => {
  await page.goto("/personal-growth/learning")
  await page.getByRole("button", { name: "Log learning" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#l-title").fill("Verbs")
  await form.locator("#l-topic").fill("English")
  await form.locator("#l-minutes").fill("90")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()

  await page.goto("/reports")
  await expect(card(page, "Income")).toContainText("₭500,000")
  await expect(card(page, "Income")).toContainText("No earlier data to compare")
  await expect(card(page, "Expenses")).toContainText("₭200,000")
  await expect(card(page, "Net savings")).toContainText(/₭300,000\s*60% of income kept/)
  await expect(section(page, "Spending by category")).toContainText(/Uncategorised\s*₭200,000 · 100%/)
  await expect(section(page, "Learning")).toContainText(/1h 30m\s*1 session/)
  await page.getByText("Show as table").click()
  await expect(section(page, "Income vs expenses").getByRole("row").last()).toContainText(/₭500,000.*₭200,000.*₭300,000/s)

  await page.getByRole("button", { name: "Last 6 months" }).click()
  await expect(page.getByRole("button", { name: "Last 6 months" })).toHaveAttribute("aria-pressed", "true")
  await expect(card(page, "Net savings")).toContainText("₭300,000")
  await page.getByRole("combobox", { name: "Currency" }).selectOption("USD")
  await expect(section(page, "Spending by category")).toContainText("No spending in this period.")
})

test("Export PDF opens the print window of the browser, without the buttons on the paper", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => void document.documentElement.setAttribute("data-printed", "yes")
  })
  await page.goto("/reports")
  const exportPdf = page.getByRole("button", { name: "Export PDF" })
  await exportPdf.click()
  await expect(page.locator("html")).toHaveAttribute("data-printed", "yes")
  await page.emulateMedia({ media: "print" })
  await expect(exportPdf).toBeHidden()
  await expect(page.getByRole("complementary")).toBeHidden()
  await expect(card(page, "Income")).toBeVisible()
})
