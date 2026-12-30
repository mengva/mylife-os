import type { Page } from "@playwright/test"
import { accountCard, card, confirmDelete, createAccount, transactionRow } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

// Rent, salary and subscriptions: recording one that is due makes a transaction.

// Each test goes through several pages, which takes a slow computer about a minute.
test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  // Every month from today, so it is due now.
  await page.goto("/finance/recurring")
  await page.getByRole("main").getByRole("button", { name: "New recurring item" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#rc-title").fill("Rent")
  await form.locator("#rc-amount").fill("200000")
  await form.locator("#rc-account").selectOption({ index: 1 })
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
  await expect(card(page, "Rent")).toContainText("Due today")
})

const NEXT_MONTH = /Due .+ · in (28|29|30|31) days/

/** Answers the form that asks for the account and the amount. */
async function saveRecord(page: Page, amount?: number): Promise<void> {
  const form = page.getByRole("dialog", { name: "Record expense" })
  if (amount !== undefined) await form.locator("#rr-amount").fill(String(amount))
  await form.getByRole("button", { name: "Record" }).click()
  await expect(form).toBeHidden()
}

const expectBalance = async (page: Page, balance: string) => {
  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Wallet")).toContainText(balance)
}

test("recording makes a transaction once and moves to the next date; another amount counts only this time", async ({ page }) => {
  await card(page, "Rent").getByRole("button", { name: "Record" }).click()
  await saveRecord(page, 210_000)
  await expect(card(page, "Rent")).toContainText(NEXT_MONTH)
  await expect(card(page, "Rent")).toContainText("₭200,000")

  await card(page, "Rent").getByRole("button", { name: "History" }).click()
  const history = page.getByRole("dialog", { name: "History · Rent" })
  await expect(history.getByRole("listitem")).toHaveCount(1)
  await expect(history.getByRole("listitem")).toContainText(/Wallet.*₭210,000/s)

  await page.goto("/finance/transactions")
  await expect(transactionRow(page, "₭210,000")).toHaveCount(1)
  await expectBalance(page, "₭790,000")
})

test("a skipped date takes no money, and can still be recorded from the history", async ({ page }) => {
  await card(page, "Rent").getByRole("button", { name: "Skip" }).click()
  await expect(card(page, "Rent")).toContainText(NEXT_MONTH)
  await expectBalance(page, "₭1,000,000")

  await page.goto("/finance/recurring")
  await card(page, "Rent").getByRole("button", { name: "History" }).click()
  const history = page.getByRole("dialog", { name: "History · Rent" })
  await expect(history.getByRole("listitem")).toContainText("No transaction")
  await history.getByRole("button", { name: "Record" }).click()
  await saveRecord(page)
  // The next date stays the same.
  await expect(card(page, "Rent")).toContainText(NEXT_MONTH)
  await expectBalance(page, "₭800,000")
})

test("a paused item cannot be recorded, and is due again when it is resumed", async ({ page }) => {
  await card(page, "Rent").getByRole("button", { name: "Pause" }).click()
  await expect(card(page, "Rent")).toContainText("No reminders until you resume it")
  await expect(card(page, "Rent").getByRole("button", { name: "Record" })).toHaveCount(0)
  await page.getByLabel("Show paused and ended").uncheck()
  await expect(card(page, "Rent")).toHaveCount(0)
  await page.getByLabel("Show paused and ended").check()

  await card(page, "Rent").getByRole("button", { name: "Resume" }).click()
  await expect(card(page, "Rent")).toContainText("Due today")
})

test("deleting an item keeps its transactions, and restoring it brings its history back", async ({ page }) => {
  await card(page, "Rent").getByRole("button", { name: "Record" }).click()
  await saveRecord(page)
  await expect(card(page, "Rent")).toContainText(NEXT_MONTH)
  await card(page, "Rent").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(card(page, "Rent")).toHaveCount(0)
  await expectBalance(page, "₭800,000")

  await restoreFromTrash(page, "Rent")
  await expectBalance(page, "₭800,000")
  await page.goto("/finance/recurring")
  await card(page, "Rent").getByRole("button", { name: "History" }).click()
  await expect(page.getByRole("dialog", { name: "History · Rent" }).getByRole("listitem")).toContainText("₭200,000")
})
