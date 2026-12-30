import { accountCard, addTransaction, confirmDelete, createAccount, openTransactionForm, total, transactionRow, undo } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { refuseTrash } from "./helpers/trash"
import { newUser, register, type User } from "./helpers/users"

let user: User

test.beforeEach(async ({ page }) => {
  user = newUser()
  await register(page, user)
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await expect(accountCard(page, "Wallet")).toContainText("₭1,000,000")
  await page.goto("/finance/transactions")
})

test("income and expenses change the totals and the account's balance", async ({ page }) => {
  await addTransaction(page, { type: "Income", amount: 500_000, note: "Salary" })
  await addTransaction(page, { amount: 120_000, note: "Market" })

  await expect(transactionRow(page, "Salary")).toContainText("+₭500,000")
  await expect(transactionRow(page, "Market")).toContainText("−₭120,000")
  await expect(total(page, "Income")).toHaveText("₭500,000")
  await expect(total(page, "Expense")).toHaveText("₭120,000")
  await expect(total(page, "Net")).toHaveText("₭380,000")

  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Wallet")).toContainText("₭1,380,000")
})

test("a form opened before the accounts are loaded takes the default account and keeps what was typed", async ({ page }) => {
  await createAccount(page, { name: "Second", opening: 0 })
  let letAccountsLoad = () => {}
  const accountsMayLoad = new Promise<void>((resolve) => (letAccountsLoad = resolve))
  await page.route(/finance\.accounts\.list/, async (route) => {
    await accountsMayLoad
    await route.continue()
  })
  await page.goto("/finance/transactions")

  const form = await openTransactionForm(page)
  await form.locator("#tx-amount").fill("45000")
  await form.locator("#tx-note").fill("Taxi")
  await expect(form.locator("#tx-account")).toContainText("Create an account first")
  letAccountsLoad()
  await expect(form.locator("#tx-account option:checked")).toContainText("Wallet")
  await expect(form.locator("#tx-amount")).toHaveValue("45000")
  await form.getByRole("button", { name: "Save" }).click()

  await expect(transactionRow(page, "Taxi")).toContainText("−₭45,000")
  await expect(transactionRow(page, "Taxi")).toContainText("Wallet")
})

test("a changed transaction is still changed after a reload", async ({ page }) => {
  await addTransaction(page, { amount: 120_000, note: "Market" })
  await transactionRow(page, "Market").getByRole("button", { name: /Market/ }).click()
  const form = page.getByRole("dialog", { name: "Edit transaction" })
  await expect(form.locator("#tx-amount")).toHaveValue("120000")
  await form.locator("#tx-amount").fill("90000")
  await form.locator("#tx-note").fill("Night market")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()

  await page.reload()
  await expect(transactionRow(page, "Night market")).toContainText("−₭90,000")
  await expect(total(page, "Expense")).toHaveText("₭90,000")
})

test("a deleted transaction leaves the totals, and Undo brings it back", async ({ page }) => {
  await addTransaction(page, { amount: 120_000, note: "Market" })
  await addTransaction(page, { amount: 30_000, note: "Coffee" })
  await expect(total(page, "Expense")).toHaveText("₭150,000")

  await transactionRow(page, "Market").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(transactionRow(page, "Market")).toHaveCount(0)
  await expect(total(page, "Expense")).toHaveText("₭30,000")

  await undo(page)
  await expect(transactionRow(page, "Market")).toContainText("−₭120,000")
  await expect(total(page, "Expense")).toHaveText("₭150,000")

  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Wallet")).toContainText("₭850,000")
})

test("amounts in another currency are totalled apart", async ({ page }) => {
  await addTransaction(page, { amount: 120_000, note: "Market" })
  await createAccount(page, { name: "Dollars", opening: 100, currency: "USD" })
  await page.goto("/finance/transactions")
  const form = await openTransactionForm(page)
  await form.locator("#tx-account").selectOption({ label: await form.locator("#tx-account option", { hasText: "Dollars" }).innerText() })
  await form.locator("#tx-amount").fill("10.5")
  await form.locator("#tx-note").fill("Hosting")
  await form.getByRole("button", { name: "Save" }).click()

  await expect(transactionRow(page, "Hosting")).toContainText("−$10.50")
  await expect(total(page, "Expense")).toHaveText(["₭120,000", "$10.50"])
})

test("a transaction that cannot be copied to the trash is not deleted", async ({ page }) => {
  await addTransaction(page, { amount: 120_000, note: "Market" })
  await refuseTrash(user)

  await transactionRow(page, "Market").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(page.getByText("Something went wrong. Please try again.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0)

  await page.reload()
  await expect(transactionRow(page, "Market")).toContainText("−₭120,000")
  await expect(total(page, "Expense")).toHaveText("₭120,000")
})
