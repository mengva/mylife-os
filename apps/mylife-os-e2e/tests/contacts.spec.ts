import type { Page } from "@playwright/test"
import { card, confirmDelete } from "./helpers/finance"
import { TALL_RECEIPT, TALL_RECEIPT_WIDTH } from "./helpers/receipt-image"
import { expect, test } from "./helpers/test"
import { restoreFromTrash } from "./helpers/trash"
import { newUser, register } from "./helpers/users"

// The people a person lends to or borrows from, and the debts with them.

test.describe.configure({ timeout: 120_000 })

async function addContact(page: Page, name: string, fill: (form: ReturnType<Page["getByRole"]>) => Promise<void> = async () => undefined): Promise<void> {
  await page.goto("/finance/contacts")
  await page.getByRole("main").getByRole("button", { name: "New contact" }).first().click()
  const form = page.getByRole("dialog")
  await form.locator("#contact-name").fill(name)
  await fill(form)
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

/** Adds a debt with a contact, or with a person who is only a name. */
async function addDebt(page: Page, person: { contact: string } | { name: string }): Promise<void> {
  await page.goto("/finance/debts")
  await page.getByRole("main").getByRole("button", { name: "New debt" }).first().click()
  const form = page.getByRole("dialog")
  if ("contact" in person) {
    await form.locator("#db-contact").selectOption({ label: person.contact })
    // The name comes with the contact.
    await expect(form.locator("#db-person")).toHaveValue(person.contact)
  } else {
    await form.locator("#db-person").fill(person.name)
  }
  await form.locator("#db-amount").fill("100000")
  await form.getByRole("button", { name: "Save" }).click()
  await expect(form).toBeHidden()
}

test.beforeEach(({ page }) => register(page, newUser()))

test("a contact is saved with its photo and can be searched; a wrong phone number is refused", async ({ page }) => {
  await addContact(page, "Vanh")
  await addContact(page, "Kham", async (form) => {
    await form.locator("#contact-phone").fill("123")
    await form.getByRole("button", { name: "Save" }).click()
    await expect(form.getByRole("alert")).toBeVisible()
    await form.locator("#contact-phone").fill("020 5555 1234")
    await form.getByLabel("Choose photo").setInputFiles(TALL_RECEIPT)
  })
  await page.reload()
  await expect(card(page, "Kham").locator("img")).toHaveJSProperty("naturalWidth", TALL_RECEIPT_WIDTH)
  await expect(card(page, "Kham").getByRole("link", { name: "Call Kham" })).toContainText("55551234")

  await page.getByRole("searchbox").fill("kha")
  await expect(card(page, "Vanh")).toHaveCount(0)
  await expect(card(page, "Kham")).toBeVisible()
  await page.getByRole("searchbox").fill("nobody")
  await expect(page.getByText("No contacts match your search.")).toBeVisible()
})

test("a contact leads to the debts with this person only", async ({ page }) => {
  await addContact(page, "Kham")
  await addDebt(page, { contact: "Kham" })
  await addDebt(page, { name: "Somebody" })
  await page.goto("/finance/contacts")
  await expect(card(page, "Kham")).toContainText("1 debt")
  await card(page, "Kham").getByRole("link", { name: "View debts" }).click()
  await expect(page).toHaveURL(/\/finance\/debts\?contact=/)
  await expect(card(page, "Kham")).toBeVisible()
  await expect(card(page, "Somebody")).toHaveCount(0)
})

test("deleting a contact keeps the debt with its name, and restoring links them again", async ({ page }) => {
  await addContact(page, "Kham")
  await addDebt(page, { contact: "Kham" })
  await page.goto("/finance/contacts")
  await card(page, "Kham").getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(card(page, "Kham")).toHaveCount(0)
  await page.goto("/finance/debts")
  await expect(card(page, "Kham")).toContainText("₭100,000")

  await restoreFromTrash(page, "Kham")
  await page.goto("/finance/contacts")
  await expect(card(page, "Kham")).toContainText("1 debt")
})

test("an archived contact is hidden until it is restored", async ({ page }) => {
  await addContact(page, "Kham")
  await card(page, "Kham").getByRole("button", { name: "Archive" }).click()
  await expect(card(page, "Kham")).toHaveCount(0)
  await page.getByLabel("Show archived contacts").check()
  await expect(card(page, "Kham")).toContainText("Archived")
  await card(page, "Kham").getByRole("button", { name: "Restore" }).click()
  await expect(card(page, "Kham")).not.toContainText("Archived")
})
