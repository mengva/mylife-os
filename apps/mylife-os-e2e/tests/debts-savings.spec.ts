import { accountCard, card, confirmDelete, createAccount, total, transactionRow } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

// These two follow the money through many pages, which takes a slow computer about a minute.
test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
})

const expectBalance = async (page: Parameters<typeof accountCard>[0], balance: string) => {
  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Wallet")).toContainText(balance)
}

test("paying a debt lowers it and the account, and deleting the debt takes the payment back", async ({ page }) => {
  await page.goto("/finance/debts")
  await page.getByRole("main").getByRole("button", { name: "New debt" }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.locator("#db-person").fill("Kham")
  await dialog.locator("#db-amount").fill("100000")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(card(page, "Kham")).toContainText("0 payments")

  await card(page, "Kham").getByRole("button", { name: "Record payment" }).click()
  await dialog.locator("#dp-amount").fill("40000")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(card(page, "Kham")).toContainText("1 payment")
  await expect(card(page, "Kham")).toContainText(/₭60,000\s*of ₭100,000/)

  await page.goto("/finance/transactions")
  await expect(total(page, "Expense")).toHaveText("₭40,000")
  await expect(page.getByRole("listitem").filter({ hasText: "−₭40,000" }).getByTitle("Created by a debt payment. Manage it from Debts.")).toBeDisabled()
  await expectBalance(page, "₭960,000")

  await page.goto("/finance/debts")
  await card(page, "Kham").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(card(page, "Kham")).toHaveCount(0)
  await expectBalance(page, "₭1,000,000")

  await restoreFromTrash(page, "Kham")
  await expectBalance(page, "₭960,000")
  await page.goto("/finance/debts")
  await expect(card(page, "Kham")).toContainText(/₭60,000\s*of ₭100,000/)
})

test("money put into and taken from a savings goal moves between it and the account", async ({ page }) => {
  await page.goto("/finance/savings")
  await page.getByRole("main").getByRole("button", { name: "New savings goal" }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.locator("#sg-title").fill("Laptop")
  await dialog.locator("#sg-target").fill("1000000")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog).toBeHidden()

  const move = async (button: "Add money" | "Withdraw", amount: number) => {
    await card(page, "Laptop").getByRole("button", { name: button }).click()
    await dialog.locator("#sc-account").selectOption({ index: 1 })
    await dialog.locator("#sc-amount").fill(String(amount))
    await dialog.getByRole("button", { name: "Save" }).click()
    await expect(dialog).toBeHidden()
  }
  await move("Add money", 250_000)
  await expect(card(page, "Laptop")).toContainText("25%")
  await move("Withdraw", 50_000)
  await expect(card(page, "Laptop")).toContainText(/₭200,000\s*of ₭1,000,000/)

  await page.goto("/finance/transactions")
  await expect(transactionRow(page, "Wallet")).toHaveCount(2)
  await expectBalance(page, "₭800,000")

  await page.goto("/finance/savings")
  await card(page, "Laptop").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(card(page, "Laptop")).toHaveCount(0)
  await expectBalance(page, "₭1,000,000")
  await restoreFromTrash(page, "Laptop")
  await expectBalance(page, "₭800,000")
})
