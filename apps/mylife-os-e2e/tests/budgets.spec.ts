import type { Page } from "@playwright/test"
import { card, confirmDelete, createAccount, openTransactionForm, transactionRow, undo } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

// Categories and the monthly budget: what is spent in a category counts in its budget and its bucket.

// Each test goes through several pages, which takes a slow computer about a minute.
test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await page.goto("/finance/categories")
  await page.getByRole("button", { name: "New category" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#cat-name").fill("Coffee")
  await form.locator("#cat-bucket").selectOption("WANTS")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
  await expect(card(page, "Coffee")).toContainText("Wants")
})

/** Adds an expense in the category "Coffee", dated today. */
async function buyCoffee(page: Page, amount: number, note: string): Promise<void> {
  await page.goto("/finance/transactions")
  const form = await openTransactionForm(page)
  await form.locator("#tx-amount").fill(String(amount))
  await form.locator("#tx-category").selectOption({ label: "Coffee" })
  await form.locator("#tx-note").fill(note)
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

/** Plans this month: 1,000,000 of income (40% needs, 30% wants, 30% savings), and 50,000 for coffee. */
async function planMonth(page: Page): Promise<void> {
  await page.goto("/finance/budgets")
  await page.getByRole("button", { name: "Create a budget for this month" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#bd-income").fill("1000000")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()

  await page.getByRole("button", { name: "Add category" }).click()
  await form.locator("#cb-category").selectOption({ label: "Coffee" })
  await form.locator("#cb-amount").fill("50000")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

const bucket = (page: Page, name: string) => page.getByRole("article").filter({ has: page.getByText(name, { exact: true }) })
const budgetLine = (page: Page) => page.getByRole("main").getByRole("listitem").filter({ hasText: "Coffee" })

test("an expense counts in the budget of its category, in its bucket and in what is left", async ({ page }) => {
  await planMonth(page)
  await buyCoffee(page, 60_000, "Beans")

  await page.goto("/finance/budgets")
  await expect(budgetLine(page)).toContainText(/₭60,000\s*\/\s*₭50,000/)
  await expect(bucket(page, "Wants")).toContainText(/20%\s*₭60,000\s*of ₭300,000/)
  await expect(bucket(page, "Wants")).toContainText("Left: ₭240,000")
  await expect(bucket(page, "Needs")).toContainText(/₭0\s*of ₭400,000/)
  await expect(page.getByText("Left this month").locator("..")).toContainText("₭940,000")

  // Another month has its own budget.
  await page.getByRole("button", { name: "Previous month" }).click()
  await expect(page.getByText("There is no budget in this currency for this month yet.")).toBeVisible()
  await page.getByRole("button", { name: "This month", exact: true }).click()
  await expect(budgetLine(page)).toBeVisible()
})

test("the three parts of a budget must be 100% together", async ({ page }) => {
  await planMonth(page)
  await page.getByRole("button", { name: "Edit budget" }).click()
  const form = page.getByRole("dialog")
  await form.locator("#bd-wantsRatio").fill("40")
  await expect(form).toContainText("Total: 110% (must be 100%)")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form.getByRole("alert")).toHaveText("Needs, wants and savings must add up to 100%")

  await form.locator("#bd-savingsRatio").fill("20")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
  await expect(bucket(page, "Wants")).toContainText("of ₭400,000")
})

test("a removed budget line leaves the expenses alone, and Undo brings it back", async ({ page }) => {
  await planMonth(page)
  await buyCoffee(page, 20_000, "Latte")
  await page.goto("/finance/budgets")
  await budgetLine(page).getByRole("button", { name: "Delete" }).click()
  // This question says "Remove the budget", not "Delete".
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click()
  await expect(page.getByText("No category budgets yet.")).toBeVisible()
  await expect(bucket(page, "Wants")).toContainText("₭20,000")

  await undo(page)
  await expect(budgetLine(page)).toContainText(/₭20,000\s*\/\s*₭50,000/)
})

test("deleting a category keeps its expenses, and restoring it gives them and the budget back", async ({ page }) => {
  await planMonth(page)
  await buyCoffee(page, 20_000, "Latte")
  await expect(transactionRow(page, "Latte")).toContainText("Coffee")

  await page.goto("/finance/categories")
  await expect(card(page, "Coffee")).toContainText("1 transaction")
  await card(page, "Coffee").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(card(page, "Coffee")).toHaveCount(0)
  await page.goto("/finance/transactions")
  await expect(transactionRow(page, "Latte")).toContainText("₭20,000")
  await expect(transactionRow(page, "Latte")).not.toContainText("Coffee")

  await restoreFromTrash(page, "Coffee")
  await page.goto("/finance/transactions")
  await expect(transactionRow(page, "Latte")).toContainText("Coffee")
  await page.goto("/finance/budgets")
  await expect(budgetLine(page)).toContainText(/₭20,000\s*\/\s*₭50,000/)
})

test("an archived category is hidden and not offered for new expenses, until it is restored", async ({ page }) => {
  await card(page, "Coffee").getByRole("button", { name: "Archive" }).click()
  await expect(card(page, "Coffee")).toHaveCount(0)
  await page.goto("/finance/transactions")
  const form = await openTransactionForm(page)
  await expect(form.locator("#tx-category option")).not.toHaveCount(0)
  await expect(form.locator("#tx-category option", { hasText: "Coffee" })).toHaveCount(0)

  await page.goto("/finance/categories")
  await page.getByLabel("Show archived").check()
  await expect(card(page, "Coffee")).toContainText("Archived")
  await card(page, "Coffee").getByRole("button", { name: "Restore" }).click()
  await expect(card(page, "Coffee")).not.toContainText("Archived")
})
