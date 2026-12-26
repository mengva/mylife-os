import { expect, test } from "./helpers/test"
import { countMails, newUser, readCode, register, signOut, submitSignIn } from "./helpers/users"

test("a new person registers with the code from the mail and lands on the dashboard", async ({ page }) => {
  const user = newUser()
  await register(page, user)

  await page.getByRole("button", { name: "Open profile menu" }).click()
  await expect(page.getByRole("menu")).toContainText(user.firstName)
})

test("a wrong registration code creates no account", async ({ page }) => {
  const user = newUser()
  await page.goto("/register")
  for (const [name, value] of Object.entries({ ...user, lastName: "Tester", confirmPassword: user.password })) {
    await page.locator(`input[name="${name}"]`).fill(value)
  }
  await page.getByRole("button", { name: "Send code" }).click()
  const code = await readCode(user.email)
  await page.locator('input[name="code"]').fill(code === "000000" ? "111111" : "000000")

  await expect(page.locator(".login-error")).toBeVisible()
  await expect(page).toHaveURL(/\/register$/)
  await submitSignIn(page, user.email, user.password)
  await expect(page.locator(".login-error")).toHaveText("Invalid email or password.")
})

test("signs out, and in again on the same device with only the password", async ({ page }) => {
  const user = newUser()
  await register(page, user)
  const mails = await countMails(user.email)
  await signOut(page)

  await page.goto("/finance/accounts")
  await expect(page).toHaveURL(/\/login/)

  await submitSignIn(page, user.email, user.password)
  await expect(page).toHaveURL(/\/dashboard$/)
  expect(await countMails(user.email)).toBe(mails)
})

test("a new device needs the code from the mail as well as the password", async ({ page, newBrowser }) => {
  const user = newUser()
  await register(page, user)
  const mails = await countMails(user.email)

  const other = await newBrowser()
  await submitSignIn(other, user.email, user.password)
  await expect(other).toHaveURL(/\/login-otp/)
  // The form sends itself when the code is complete.
  await other.getByLabel("6-digit verification code").last().fill(await readCode(user.email, mails))
  await expect(other).toHaveURL(/\/dashboard$/)
})

test("a wrong password is refused", async ({ page }) => {
  const user = newUser()
  await register(page, user)
  await signOut(page)

  await submitSignIn(page, user.email, "Wrong-Password-1!")
  await expect(page.locator(".login-error")).toHaveText("Invalid email or password.")
  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/login/)
})

for (const path of ["/dashboard", "/daily-life/activities", "/finance/transactions", "/settings/profile"]) {
  test(`someone who is not signed in is sent from ${path} to the sign-in page`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible()
  })
}
