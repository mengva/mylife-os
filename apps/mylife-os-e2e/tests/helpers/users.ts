import { randomInt } from "node:crypto"
import type { Page } from "@playwright/test"
import type { Mail } from "../../src/fakes/mailbox"
import { FAKES_URL } from "../../src/settings"
import { expect } from "./test"

export interface User {
  firstName: string
  email: string
  phone: string
  password: string
}

/** A person nobody else in the tests is. */
export function newUser(firstName = "Noy"): User {
  const number = String(randomInt(10_000_000)).padStart(7, "0")
  return {
    firstName,
    email: `${firstName.toLowerCase()}.${number}@example.test`,
    phone: `0205${number}`,
    password: "Correct-Horse-9!",
  }
}

const readMails = async (email: string): Promise<Mail[]> =>
  (await (await fetch(`${FAKES_URL}/mail?to=${encodeURIComponent(email)}`)).json()) as Mail[]

export const countMails = async (email: string) => (await readMails(email)).length

/** The code in the mail that comes after the first `known` ones. */
export async function readCode(email: string, known = 0): Promise<string> {
  await expect.poll(() => countMails(email), { message: `a mail to ${email}` }).toBeGreaterThan(known)
  const mail = (await readMails(email))[known]
  const code = mail?.html.match(/>(\d{6})</)?.[1]
  if (!code) throw new Error(`No 6-digit code in the mail "${mail?.subject}"`)
  return code
}

/** Registers through the page, as a person does, and ends on the dashboard. */
export async function register(page: Page, user: User): Promise<void> {
  await page.goto("/register")
  await page.locator('input[name="firstName"]').fill(user.firstName)
  await page.locator('input[name="lastName"]').fill("Tester")
  await page.locator('input[name="email"]').fill(user.email)
  await page.locator('input[name="phone"]').fill(user.phone)
  await page.locator('input[name="password"]').fill(user.password)
  await page.locator('input[name="confirmPassword"]').fill(user.password)
  await page.getByRole("button", { name: "Send code" }).click()

  await expect(page.getByRole("heading", { name: "Confirm your email" })).toBeVisible()
  // The form sends itself when the code is complete.
  await page.locator('input[name="code"]').fill(await readCode(user.email))
  await expect(page).toHaveURL(/\/dashboard$/)
}

/** Makes a registered person an administrator (or a member again), and shows it in their browser. */
export async function giveRole(page: Page, user: User, role: "USER" | "ADMIN" | "SUPER_ADMIN"): Promise<void> {
  const answer = await fetch(`${FAKES_URL}/role?${new URLSearchParams({ email: user.email, role })}`)
  if (!answer.ok) throw new Error(await answer.text())
  await page.reload()
}

/** Fills in the sign-in form and sends it. */
export async function submitSignIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login")
  await page.locator('input[name="email"]').fill(email)
  await page.locator('input[name="password"]').fill(password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Open profile menu" }).click()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Confirm" }).click()
  await expect(page).toHaveURL(/\/login$/)
}
