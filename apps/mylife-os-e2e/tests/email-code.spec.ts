import type { Page } from "@playwright/test"
import { expect, test } from "./helpers/test"
import { countMails, newUser, readCode, register, signOut, submitSignIn } from "./helpers/users"

// Signing in with a code instead of a password, and setting a new password with a code.
// The limits and times of a code are tested in the server (auth.codes.test.ts).

const wrongCodeFor = (code: string) => (code === "000000" ? "111111" : "000000")

/** The first step of both pages: the email. */
async function askForCode(page: Page, path: "/login-email-code" | "/reset-password", email: string): Promise<void> {
  await page.goto(path)
  await page.locator('input[name="email"]').fill(email)
  await page.locator('button[type="submit"]').click()
  await expect(page.locator('input[name="code"]')).toBeVisible()
}

async function fillReset(page: Page, code: string, password: string): Promise<void> {
  await page.locator('input[name="code"]').fill(code)
  await page.locator('input[name="password"]').fill(password)
  await page.locator('input[name="confirmPassword"]').fill(password)
  await page.getByRole("button", { name: "Reset password" }).click()
}

test("signs in on a new device with a code, and later there with the password alone", async ({ page, newBrowser }) => {
  const user = newUser()
  await register(page, user)
  const mails = await countMails(user.email)

  const other = await newBrowser()
  await other.goto("/login")
  await other.getByRole("link", { name: "Sign in with an email code instead" }).click()
  // The page before has an email field too.
  await expect(other.getByRole("heading", { name: "Sign in with an email code" })).toBeVisible()
  await other.locator('input[name="email"]').fill(user.email)
  await other.getByRole("button", { name: "Send code" }).click()
  const code = await readCode(user.email, mails)
  // Another code can be asked for only after a while.
  await expect(other.getByRole("button", { name: /^Resend in \d+s$/ })).toBeDisabled()

  // The form sends itself when the code is complete.
  await other.locator('input[name="code"]').fill(wrongCodeFor(code))
  await expect(other.locator(".login-error")).toBeVisible()
  await expect(other.locator('input[name="code"]')).toHaveValue("")
  await other.locator('input[name="code"]').fill(code)
  await expect(other).toHaveURL(/\/dashboard$/)

  // The first device stays signed in, and the new one is trusted now.
  await page.goto("/settings/profile")
  await expect(page.getByRole("heading", { name: "Your devices" })).toBeVisible()
  await signOut(other)
  await submitSignIn(other, user.email, user.password)
  await expect(other).toHaveURL(/\/dashboard$/)
  expect(await countMails(user.email)).toBe(mails + 1)
})

test('without "Keep me signed in", the session ends with the browser', async ({ page, newBrowser }) => {
  const user = newUser()
  await register(page, user)
  for (const keep of [true, false]) {
    const mails = await countMails(user.email)
    const other = await newBrowser()
    await other.goto("/login-email-code")
    await other.locator('input[name="email"]').fill(user.email)
    await other.getByRole("checkbox", { name: "Keep me signed in" }).setChecked(keep)
    await other.getByRole("button", { name: "Send code" }).click()
    await other.locator('input[name="code"]').fill(await readCode(user.email, mails))
    await expect(other).toHaveURL(/\/dashboard$/)

    const session = (await other.context().cookies()).find(({ name }) => name === "tok_auth")
    // -1: the browser forgets the cookie when it closes.
    expect(session?.expires === -1).toBe(!keep)
  }
})

test("a forgotten password is replaced with a code, and every device is signed out", async ({ page, newBrowser }) => {
  const user = newUser()
  const newPassword = "Another-Horse-8!"
  await register(page, user)
  const mails = await countMails(user.email)

  const other = await newBrowser()
  await other.goto("/login")
  await other.getByRole("link", { name: "Forgot password?" }).click()
  // The page before has an email field too.
  await expect(other.getByRole("heading", { name: "Forgot your password?" })).toBeVisible()
  await other.locator('input[name="email"]').fill(user.email)
  await other.getByRole("button", { name: "Send reset code" }).click()
  const code = await readCode(user.email, mails)

  await fillReset(other, wrongCodeFor(code), newPassword)
  await expect(other.locator(".login-error")).toBeVisible()
  // Only the code is asked for again: the new password stays in the form.
  await expect(other.locator('input[name="password"]')).toHaveValue(newPassword)
  await other.locator('input[name="code"]').fill(code)
  await other.getByRole("button", { name: "Reset password" }).click()
  await expect(other.getByRole("heading", { name: "Password updated" })).toBeVisible()
  // The code, and then the notice that the password was changed.
  await expect.poll(() => countMails(user.email)).toBe(mails + 2)

  await page.goto("/settings/profile")
  await expect(page).toHaveURL(/\/login/)
  await submitSignIn(page, user.email, user.password)
  await expect(page.locator(".login-error")).toHaveText("Invalid email or password.")
  await submitSignIn(page, user.email, newPassword)
  await expect(page).toHaveURL(/\/dashboard$/)
})

test("a page does not show whether an email has an account", async ({ page }) => {
  const user = newUser()
  await register(page, user)
  await signOut(page)
  const stranger = newUser("Nobody")

  for (const path of ["/login-email-code", "/reset-password"] as const) {
    const seen: string[] = []
    for (const { email } of [user, stranger]) {
      await askForCode(page, path, email)
      const text = await page.locator("form").innerText()
      // The email itself and the seconds that count down are different every time.
      seen.push(text.replace(email, "<email>").replace(/\d+s/, "<seconds>"))
    }
    expect(seen[1]).toBe(seen[0])
  }
  expect(await countMails(stranger.email)).toBe(0)
})
