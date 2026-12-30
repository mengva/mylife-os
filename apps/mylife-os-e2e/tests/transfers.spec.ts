import type { Locator, Page } from "@playwright/test"
import { accountCard, confirmDelete, createAccount, undo } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await createAccount(page, { name: "Savings", opening: 200_000 })
})

const transferDialog = (page: Page): Locator => page.getByRole("dialog", { name: "Transfer between accounts" })
const transferRow = (page: Page, note: string): Locator => page.getByRole("listitem").filter({ hasText: note })

async function openTransfer(page: Page): Promise<Locator> {
  await page.getByRole("main").getByRole("button", { name: "Transfer", exact: true }).click()
  return transferDialog(page)
}

/** The options also show the balance, so an account is chosen by a part of its text. */
async function choose(select: Locator, account: string): Promise<void> {
  await select.selectOption(await select.locator("option", { hasText: account }).getAttribute("value"))
}

async function fillTransfer(form: Locator, transfer: { from: string; to: string; amount: number; note: string }): Promise<void> {
  await choose(form.locator("#tr-from"), transfer.from)
  await choose(form.locator("#tr-to"), transfer.to)
  await form.locator("#tr-amount").fill(String(transfer.amount))
  await form.locator("#tr-note").fill(transfer.note)
}

const submit = (form: Locator) => form.getByRole("button", { name: "Transfer", exact: true }).click()

test("a transfer moves money from one account to the other, and the total stays the same", async ({ page }) => {
  const form = await openTransfer(page)
  await fillTransfer(form, { from: "Wallet", to: "Savings", amount: 300_000, note: "Rainy day" })
  await submit(form)
  await expect(form).toBeHidden()

  for (const reload of [false, true]) {
    if (reload) await page.reload()
    await expect(accountCard(page, "Wallet")).toContainText("₭700,000")
    await expect(accountCard(page, "Savings")).toContainText("₭500,000")
    await expect(page.getByRole("main").getByText("₭1,200,000", { exact: true })).toBeVisible()
    await expect(transferRow(page, "Rainy day")).toContainText("₭300,000")
  }
})

test("between two currencies both amounts are asked for, and each account gets its own", async ({ page }) => {
  await createAccount(page, { name: "Travel", opening: 0, currency: "USD" })
  const form = await openTransfer(page)
  await fillTransfer(form, { from: "Wallet", to: "Travel", amount: 430_000, note: "Trip" })
  await submit(form)
  await expect(form).toContainText("The two accounts use different currencies. Enter the amount received too")

  await form.locator("#tr-received").fill("20.5")
  await expect(form).toContainText("Rate: 1 USD = 20,975.6 LAK")
  await submit(form)
  await expect(form).toBeHidden()

  await expect(accountCard(page, "Wallet")).toContainText("₭570,000")
  await expect(accountCard(page, "Travel")).toContainText("$20.50")
  await expect(transferRow(page, "Trip")).toContainText("₭430,000")
  await expect(transferRow(page, "Trip")).toContainText("$20.50")
})

test("a deleted transfer gives the money back, and Undo moves it again", async ({ page }) => {
  const form = await openTransfer(page)
  await fillTransfer(form, { from: "Wallet", to: "Savings", amount: 300_000, note: "Mistake" })
  await submit(form)
  await expect(form).toBeHidden()

  await transferRow(page, "Mistake").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(transferRow(page, "Mistake")).toHaveCount(0)
  await expect(accountCard(page, "Savings")).toContainText("₭200,000")

  await undo(page)
  await expect(transferRow(page, "Mistake")).toContainText("₭300,000")
  await expect(accountCard(page, "Wallet")).toContainText("₭700,000")
  await expect(accountCard(page, "Savings")).toContainText("₭500,000")
})

test("a transfer to the same account is refused, and an archived account is not offered", async ({ page }) => {
  await createAccount(page, { name: "Old bank", opening: 0 })
  await accountCard(page, "Old bank").getByRole("button", { name: "Archive" }).click()
  await expect(accountCard(page, "Old bank")).toHaveCount(0)
  await page.getByRole("checkbox", { name: "Show archived accounts" }).check()
  await expect(accountCard(page, "Old bank")).toContainText("Archived")

  const form = await openTransfer(page)
  await expect(form.locator("#tr-from option")).toHaveCount(2)
  await expect(form.locator("#tr-to option", { hasText: "Old bank" })).toHaveCount(0)

  await fillTransfer(form, { from: "Wallet", to: "Wallet", amount: 1_000, note: "Nowhere" })
  await submit(form)
  await expect(form).toContainText("Choose two different accounts")
  await page.keyboard.press("Escape")
  await expect(form).toBeHidden()
  await expect(accountCard(page, "Wallet")).toContainText("₭1,000,000")
  await expect(transferRow(page, "Nowhere")).toHaveCount(0)
})
