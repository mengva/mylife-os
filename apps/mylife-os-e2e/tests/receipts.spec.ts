import type { Locator, Page } from "@playwright/test"
import { addTransaction, confirmDelete, createAccount, receiptInput, transactionRow, undo } from "./helpers/finance"
import { TALL_RECEIPT, TALL_RECEIPT_WIDTH, WIDE_RECEIPT, WIDE_RECEIPT_WIDTH } from "./helpers/receipt-image"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

const receiptsButton = (page: Page, count: number): Locator =>
  transactionRow(page, "Market").getByRole("button", { name: `View receipts (${count})` })
const receiptsDialog = (page: Page): Locator => page.getByRole("dialog", { name: /^Receipts/ })

/** The image really arrived and was drawn: a broken one has width 0. */
const expectShown = (image: Locator, width: number) =>
  expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(width)

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createAccount(page, { name: "Wallet", opening: 1_000_000 })
  await page.goto("/finance/transactions")
  await addTransaction(page, { amount: 120_000, note: "Market", receipts: [TALL_RECEIPT] })
  await expect(receiptsButton(page, 1)).toBeVisible()
})

test("a receipt chosen in the form can be viewed, and a second one added", async ({ page }) => {
  await receiptsButton(page, 1).click()
  const dialog = receiptsDialog(page)
  await expectShown(dialog.getByAltText(TALL_RECEIPT.name), TALL_RECEIPT_WIDTH)

  await receiptInput(dialog).setInputFiles(WIDE_RECEIPT)
  await expect(dialog.getByRole("heading")).toContainText("2/")
  await dialog.getByRole("button", { name: "Show receipt 2" }).click()
  await expectShown(dialog.getByAltText(WIDE_RECEIPT.name), WIDE_RECEIPT_WIDTH)

  await page.reload()
  await expect(receiptsButton(page, 2)).toBeVisible()
})

test("a deleted receipt is gone, and Undo brings it back", async ({ page }) => {
  await receiptsButton(page, 1).click()
  const dialog = receiptsDialog(page)
  await dialog.getByRole("button", { name: "Delete" }).click()
  await confirmDelete(page)
  await expect(dialog).toContainText("No receipts yet.")

  await undo(page)
  await expectShown(dialog.getByAltText(TALL_RECEIPT.name), TALL_RECEIPT_WIDTH)
})

test("Escape closes the question first and the receipts only when it is pressed again", async ({ page }) => {
  await receiptsButton(page, 1).click()
  const dialog = receiptsDialog(page)
  await dialog.getByRole("button", { name: "Delete" }).click()
  const question = page.getByRole("dialog", { name: /^Delete/ })
  await expect(question).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(question).toBeHidden()
  await expect(dialog.getByRole("button", { name: "Delete" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(receiptsButton(page, 1)).toBeVisible()
})

test("only the owner can open the link of a receipt", async ({ page, newBrowser }) => {
  await receiptsButton(page, 1).click()
  const link = (await receiptsDialog(page).getByRole("link", { name: "Open image" }).getAttribute("href")) ?? ""
  expect(link).toContain("/media/receipts/")

  const owner = await page.request.get(link)
  expect(owner.status()).toBe(200)
  expect(await owner.body()).toEqual(TALL_RECEIPT.buffer)

  const guest = await newBrowser()
  expect((await guest.request.get(new URL(link, page.url()).href)).status()).toBe(401)

  const stranger = await newBrowser()
  await register(stranger, newUser("Kham"))
  const refused = await stranger.request.get(new URL(link, page.url()).href)
  expect(refused.status()).toBe(404)
  expect(refused.headers()["content-type"]).toContain("application/json")
})
