import type { Locator, Page } from "@playwright/test"
import { accountCard, card, createAccount, openTransactionForm } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// An amount that is left empty is missing. The form says so, not "must be a number".

// Each test goes through several forms, which takes a slow computer about a minute.
test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
})

const form = (page: Page) => page.getByRole("dialog")
const save = (page: Page) => form(page).locator('button[type="submit"]').click()
const open = (page: Page, button: string) => page.getByRole("main").getByRole("button", { name: button }).first().click()
// Goes on after a wrong text, so that one run shows every form.
const expectText = expect.configure({ soft: true, timeout: 5000 })

/** Empties the field, or finds it empty, and saves: the form stays open and says that it is needed. */
async function expectRequired(page: Page, ...fields: string[]): Promise<void> {
  for (const field of fields) await form(page).locator(field).fill("")
  await save(page)
  for (const field of fields) {
    await expectText(form(page).locator(field)).toHaveAccessibleDescription(/ is required$/)
    await expect(form(page).locator(field)).toHaveAttribute("aria-invalid", "true")
  }
}

async function saveAndClose(page: Page, field: Locator, amount: string): Promise<void> {
  await field.fill(amount)
  await save(page)
  await expect(form(page)).toBeHidden()
}

test("accounts, transfers, transactions and budgets", async ({ page }) => {
  await createAccount(page, { name: "Bank", opening: 0 })
  // Also when it is changed: an empty amount does not keep the old one without a word.
  await accountCard(page, "Wallet").getByRole("button", { name: "Edit" }).click()
  await expectRequired(page, "#acc-opening")
  await saveAndClose(page, page.locator("#acc-opening"), "2000000")
  await expect(accountCard(page, "Wallet")).toContainText("₭2,000,000")

  await page.getByRole("main").getByRole("button", { name: "Transfer", exact: true }).click()
  await expectRequired(page, "#tr-amount")
  await saveAndClose(page, page.locator("#tr-amount"), "500000")
  await expect(accountCard(page, "Wallet")).toContainText("₭1,500,000")

  await page.goto("/finance/transactions")
  await openTransactionForm(page)
  await expectRequired(page, "#tx-amount")

  await page.goto("/finance/categories")
  await open(page, "New category")
  await page.locator("#cat-name").fill("Coffee")
  await save(page)
  await expect(form(page)).toBeHidden()
  await page.goto("/finance/budgets")
  await open(page, "Create a budget for this month")
  await expectRequired(page, "#bd-income", "#bd-needsRatio", "#bd-wantsRatio", "#bd-savingsRatio")
  for (const [field, percent] of [["needs", "50"], ["wants", "30"], ["savings", "20"]]) await page.locator(`#bd-${field}Ratio`).fill(percent!)
  await saveAndClose(page, page.locator("#bd-income"), "1000000")
  await open(page, "Add category")
  await page.locator("#cb-category").selectOption({ label: "Coffee" })
  await expectRequired(page, "#cb-amount")
})

test("debts, savings goals and recurring items", async ({ page }) => {
  await page.goto("/finance/debts")
  await open(page, "New debt")
  await page.locator("#db-person").fill("Kham")
  await expectRequired(page, "#db-amount")
  await saveAndClose(page, page.locator("#db-amount"), "100000")
  await card(page, "Kham").getByRole("button", { name: "Record payment" }).click()
  await expectRequired(page, "#dp-amount")
  await saveAndClose(page, page.locator("#dp-amount"), "40000")
  await expect(card(page, "Kham")).toContainText(/₭60,000\s*of ₭100,000/)

  await page.goto("/finance/savings")
  await open(page, "New savings goal")
  await page.locator("#sg-title").fill("Laptop")
  await expectRequired(page, "#sg-target")
  await saveAndClose(page, page.locator("#sg-target"), "100000")
  await card(page, "Laptop").getByRole("button", { name: "Add money" }).click()
  await expectRequired(page, "#sc-amount")
  await saveAndClose(page, page.locator("#sc-amount"), "25000")
  await expect(card(page, "Laptop")).toContainText("₭25,000")

  await page.goto("/finance/recurring")
  await open(page, "New recurring item")
  await page.locator("#rc-title").fill("Rent")
  await page.locator("#rc-account").selectOption({ index: 1 })
  await expectRequired(page, "#rc-amount")
  await saveAndClose(page, page.locator("#rc-amount"), "50000")
})

// The server takes a missing amount here as "the saved one", so the form must not send it as missing.
test("a recurring item is not recorded while its amount is empty", async ({ page }) => {
  await page.goto("/finance/recurring")
  await open(page, "New recurring item")
  await page.locator("#rc-title").fill("Rent")
  await page.locator("#rc-account").selectOption({ index: 1 })
  await saveAndClose(page, page.locator("#rc-amount"), "50000")
  await card(page, "Rent").getByRole("button", { name: "Record" }).click()
  await page.locator("#rr-amount").fill("")
  await save(page)
  await expect(page.locator("#rr-amount")).toHaveAttribute("aria-invalid", "true")
  await expect(form(page)).toBeVisible()
  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Wallet")).toContainText("₭1,000,000")
})
