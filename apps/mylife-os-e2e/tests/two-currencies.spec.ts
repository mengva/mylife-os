import type { Locator, Page } from "@playwright/test"
import { accountCard, card, createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Something in kip, paid from an account in dollars: the form also asks for the amount of the account, and says why.

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Travel", opening: 100, currency: "USD" })
})

const WHY = "Enter the amount in the currency of the account too"

const save = (form: Locator, button = "Save") => form.getByRole("button", { name: button, exact: true }).click()

/** Leaves the amount of the account empty first, then enters it. */
async function enterBothAmounts(form: Locator, accountAmount: Locator, message: string, button?: string): Promise<void> {
  await save(form, button)
  await expect(accountAmount).toHaveAttribute("aria-invalid", "true")
  await expect(form.getByRole("alert")).toHaveText(message)
  await accountAmount.fill("20.5")
  await save(form, button)
  await expect(form).toBeHidden()
}

const expectTravelPaid = async (page: Page) => {
  await page.goto("/finance/accounts")
  await expect(accountCard(page, "Travel")).toContainText("$79.50")
}

test("a debt payment asks for the amount of the account", async ({ page }) => {
  await page.goto("/finance/debts")
  await page.getByRole("main").getByRole("button", { name: "New debt" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#db-person").fill("Kham")
  await form.locator("#db-currency").selectOption("LAK")
  await form.locator("#db-amount").fill("1000000")
  await save(form)
  await card(page, "Kham").getByRole("button", { name: "Record payment" }).click()
  await form.locator("#dp-amount").fill("430000")
  await enterBothAmounts(form, form.locator("#dp-account-amount"), `The account and the debt use different currencies. ${WHY}`)
  await expect(card(page, "Kham")).toContainText("₭570,000")
  await expectTravelPaid(page)
})

test("money put into a savings goal asks for the amount of the account", async ({ page }) => {
  await page.goto("/finance/savings")
  await page.getByRole("main").getByRole("button", { name: "New savings goal" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#sg-title").fill("Laptop")
  await form.locator("#sg-currency").selectOption("LAK")
  await form.locator("#sg-target").fill("1000000")
  await save(form)
  await expect(form).toBeHidden()
  await card(page, "Laptop").getByRole("button", { name: "Add money" }).click()
  await form.locator("#sc-account").selectOption({ index: 1 })
  await form.locator("#sc-amount").fill("430000")
  await enterBothAmounts(form, form.locator("#sc-account-amount"), `The account and the goal use different currencies. ${WHY}`)
  await expect(card(page, "Laptop")).toContainText("₭430,000")
  await expectTravelPaid(page)
})

test("a recurring item asks for the amount of the account when it is recorded", async ({ page }) => {
  await page.goto("/finance/recurring")
  await page.getByRole("main").getByRole("button", { name: "New recurring item" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#rc-title").fill("Rent")
  await form.locator("#rc-currency").selectOption("LAK")
  await form.locator("#rc-amount").fill("430000")
  await form.locator("#rc-account").selectOption({ index: 1 })
  await save(form)
  await expect(form).toBeHidden()
  await card(page, "Rent").getByRole("button", { name: "Record" }).click()
  await enterBothAmounts(form, form.locator("#rr-account-amount"), `The account and the recurring item use different currencies. ${WHY}`, "Record")
  await expectTravelPaid(page)
})
