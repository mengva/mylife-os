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

test("removing another device signs it out, and its password is no longer enough", async ({ page, newBrowser }) => {
  const user = newUser()
  await register(page, user)
  const mails = await countMails(user.email)
  const lost = await newBrowser()
  await submitSignIn(lost, user.email, user.password)
  await lost.getByLabel("6-digit verification code").last().fill(await readCode(user.email, mails))
  await expect(lost).toHaveURL(/\/dashboard$/)

  await page.goto("/settings/profile")
  const devices = page.locator("section").filter({ has: page.getByRole("heading", { name: "Your devices" }) })
  await expect(devices.getByRole("listitem")).toHaveCount(2)
  // The device in use says so and cannot be removed here.
  await expect(devices.getByRole("listitem").filter({ hasText: "This device" })).toHaveCount(1)
  await expect(devices.getByRole("button", { name: /^Remove / })).toHaveCount(1)

  await devices.getByRole("button", { name: /^Remove / }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click()
  await expect(devices.getByRole("listitem")).toHaveCount(2)

  await devices.getByRole("button", { name: /^Remove / }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click()
  await expect(devices.getByRole("listitem")).toHaveCount(1)
  await expect(devices.getByRole("listitem")).toContainText("This device")

  await lost.goto("/settings/profile")
  await expect(lost).toHaveURL(/\/login/)
  await submitSignIn(lost, user.email, user.password)
  await expect(lost).toHaveURL(/\/login-otp/)
  await page.reload()
  await expect(devices.getByRole("listitem")).toHaveCount(1)
})

test("changing the password signs out the other device, keeps this one, and only the new password works", async ({ page, newBrowser }) => {
  const user = newUser()
  const newPassword = "Another-Horse-8!"
  await register(page, user)
  const mails = await countMails(user.email)
  const other = await newBrowser()
  await submitSignIn(other, user.email, user.password)
  await other.getByLabel("6-digit verification code").last().fill(await readCode(user.email, mails))
  await expect(other).toHaveURL(/\/dashboard$/)

  await page.goto("/settings/profile")
  await page.getByRole("button", { name: "Change password" }).click()
  const dialog = page.getByRole("dialog", { name: "Change password" })
  const save = dialog.getByRole("button", { name: "Save new password" })
  await dialog.getByLabel("Current password").fill("Wrong-Password-1!")
  await dialog.getByLabel("New password", { exact: false }).first().fill(newPassword)
  await dialog.getByLabel("Confirm new password").fill(newPassword)
  await save.click()
  // A wrong password is an error of its field: the person stays signed in.
  await expect(dialog.getByRole("alert")).toHaveText("The current password is not correct.")

  await dialog.getByLabel("Current password").fill(user.password)
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText("Password changed. Other devices were signed out.")).toBeVisible()
  // The code for the other device, and then the notice.
  await expect.poll(() => countMails(user.email)).toBe(mails + 2)
  await page.reload()
  await expect(page.getByRole("heading", { name: "Your devices" })).toBeVisible()

  await other.goto("/settings/profile")
  await expect(other).toHaveURL(/\/login/)
  await submitSignIn(other, user.email, user.password)
  await expect(other.locator(".login-error")).toHaveText("Invalid email or password.")
  await submitSignIn(other, user.email, newPassword)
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
