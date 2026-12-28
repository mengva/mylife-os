import type { Locator, Page } from "@playwright/test"
import type { ReceiptImage } from "./receipt-image"
import { expect } from "./test"

export async function createAccount(page: Page, account: { name: string; opening: number; currency?: string }): Promise<void> {
  await page.goto("/finance/accounts")
  // An empty page offers the same button twice.
  await page.getByRole("main").getByRole("button", { name: "New account" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#acc-name").fill(account.name)
  if (account.currency) await form.locator("#acc-currency").selectOption(account.currency)
  await form.locator("#acc-opening").fill(String(account.opening))
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

/** The card of an account on the accounts page; it shows the current balance. */
export const accountCard = (page: Page, name: string): Locator =>
  page.getByRole("article").filter({ has: page.getByRole("heading", { name, exact: true }) })

/** Opens the form for a new transaction. */
export async function openTransactionForm(page: Page): Promise<Locator> {
  await page.getByRole("main").getByRole("button", { name: "New transaction" }).first().click()
  return page.getByRole("dialog")
}

interface NewTransaction {
  type?: "Income" | "Expense"
  amount: number
  note: string
  receipts?: ReceiptImage[]
}

/** Adds a transaction to the default account, dated today. */
export async function addTransaction(page: Page, { type = "Expense", amount, note, receipts = [] }: NewTransaction): Promise<void> {
  const form = await openTransactionForm(page)
  await form.getByRole("radiogroup").getByText(type, { exact: true }).click()
  await form.locator("#tx-amount").fill(String(amount))
  await form.locator("#tx-note").fill(note)
  if (receipts.length > 0) await receiptInput(form).setInputFiles(receipts)
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

export const transactionRow = (page: Page, note: string): Locator => page.getByRole("listitem").filter({ hasText: note })

/** One of the totals above the list. */
export const total = (page: Page, label: "Income" | "Expense" | "Net"): Locator =>
  page.locator("small").getByText(label, { exact: true }).locator("..").locator("b")

export const receiptInput = (dialog: Locator): Locator => dialog.getByLabel("Choose images")

/** The card of a debt or a savings goal. */
export const card = accountCard

/**
 * Answers "Delete" in the question that is open, and waits until it is closed: that is after the server
 * answered. Until then the page behind it is hidden from `getByRole`, so everything there seems deleted.
 */
export async function confirmDelete(page: Page): Promise<void> {
  const question = page.getByRole("alertdialog").or(page.getByRole("dialog", { name: /Delete/ }))
  await question.getByRole("button", { name: "Delete" }).click()
  await expect(question).toBeHidden()
}

export const undo = (page: Page) => page.getByRole("button", { name: "Undo" }).click()
