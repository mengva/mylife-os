import type { Page } from "@playwright/test"
import { expect, test } from "./helpers/test"
import { countMails, giveRole, newUser, readCode, register, submitSignIn, type User } from "./helpers/users"

// The page where an administrator manages accounts. Who may call what is tested in the server
// (users.router.test.ts); here is what each person sees, and what a change does to the other person.

const rowOf = (page: Page, user: User) => page.getByRole("row").filter({ hasText: user.email })

/** Opens the page with only this person in the list: other tests register people at the same time. */
async function findUser(page: Page, user: User): Promise<void> {
  await page.goto("/admin/users")
  await page.getByPlaceholder("Search name, email or phone").fill(user.email)
  await expect(page.getByText("1 user", { exact: true })).toBeVisible()
  await expect(rowOf(page, user)).toBeVisible()
}

/** Chooses an action of the menu in the person's row, and confirms it. */
async function act(page: Page, user: User, action: string, confirm: string): Promise<void> {
  await rowOf(page, user).getByRole("button", { name: `Actions for ${user.firstName} Tester` }).click()
  await page.getByRole("menuitem", { name: action }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText(`${user.firstName} Tester`)
  await dialog.getByRole("button", { name: confirm, exact: true }).click()
  await expect(dialog).toBeHidden()
}

async function registerAs(page: Page, role: "ADMIN" | "SUPER_ADMIN"): Promise<User> {
  const user = newUser("Boss")
  await register(page, user)
  await giveRole(page, user, role)
  return user
}

test("a member has no link to the page, and no access to it", async ({ page }) => {
  await register(page, newUser())
  await expect(page.locator('a[href="/finance/transactions"], a[href="/dashboard"]').first()).toBeAttached()
  await expect(page.locator('a[href="/admin/users"]')).toHaveCount(0)

  await page.goto("/admin/users")
  await expect(page.getByRole("heading", { name: "No access" })).toBeVisible()
  await expect(page.getByRole("table")).toHaveCount(0)
  await page.getByRole("link", { name: "Back to dashboard" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
})

test("an admin creates an account, and the new person signs in with its password and a code", async ({ page, newBrowser }) => {
  await registerAs(page, "ADMIN")
  await page.locator('a[href="/admin/users"]').first().click()
  await page.getByRole("button", { name: "Create user" }).click()

  const person = newUser("Kham")
  const dialog = page.getByRole("dialog", { name: "Create user" })
  await dialog.getByLabel("First name").fill(person.firstName)
  await dialog.getByLabel("Last name").fill("Tester")
  await dialog.getByLabel("Email").fill(person.email)
  await dialog.getByLabel("Phone number").fill(person.phone)
  // An admin makes no other admins.
  await expect(dialog.getByLabel("Role").getByRole("option")).toHaveText(["Member"])
  // A strong password is filled in, hidden until the admin wants to see it.
  await expect(dialog.locator("#cu-password")).toHaveAttribute("type", "password")
  const password = await dialog.locator("#cu-password").inputValue()
  await dialog.getByRole("button", { name: "Create user" }).click()
  await expect(page.getByText("User created.")).toBeVisible()
  await expect(dialog).toBeHidden()

  await findUser(page, person)
  await expect(rowOf(page, person)).toContainText("Never")

  const other = await newBrowser()
  await submitSignIn(other, person.email, password)
  await expect(other).toHaveURL(/\/login-otp/)
  await other.getByLabel("6-digit verification code").last().fill(await readCode(person.email))
  await expect(other).toHaveURL(/\/dashboard$/)
})

test("an email that is used is refused, and what was typed stays", async ({ page }) => {
  const admin = await registerAs(page, "ADMIN")
  await page.goto("/admin/users")
  await page.getByRole("button", { name: "Create user" }).click()
  const dialog = page.getByRole("dialog", { name: "Create user" })
  await dialog.getByLabel("First name").fill("Kham")
  await dialog.getByLabel("Last name").fill("Tester")
  await dialog.getByLabel("Email").fill(admin.email)
  await dialog.getByLabel("Phone number").fill(newUser().phone)
  await dialog.getByRole("button", { name: "Create user" }).click()

  await expect(page.getByText("This email is already used by another account.")).toBeVisible()
  await expect(dialog.getByLabel("First name")).toHaveValue("Kham")
})

test("a deactivated person is signed out and cannot sign in, until the account is activated again", async ({ page, newBrowser }) => {
  const person = newUser("Kham")
  const theirs = await newBrowser()
  await register(theirs, person)
  await registerAs(page, "ADMIN")
  await findUser(page, person)

  await act(page, person, "Deactivate account", "Deactivate")
  await expect(rowOf(page, person)).toContainText("Inactive")
  await theirs.goto("/dashboard")
  await expect(theirs).toHaveURL(/\/login/)
  // The answer does not say why.
  await submitSignIn(theirs, person.email, person.password)
  await expect(theirs.locator(".login-error")).toHaveText("Invalid email or password.")

  await act(page, person, "Activate account", "Activate")
  await expect(rowOf(page, person)).not.toContainText("Inactive")
  await submitSignIn(theirs, person.email, person.password)
  await expect(theirs).toHaveURL(/\/dashboard$/)
})

test("signing a person out of all devices ends the session, and the password still works", async ({ page, newBrowser }) => {
  const person = newUser("Kham")
  const theirs = await newBrowser()
  await register(theirs, person)
  await registerAs(page, "ADMIN")
  await findUser(page, person)
  await expect(rowOf(page, person)).toContainText("1 active session")

  await act(page, person, "Sign out of all devices", "Sign out")
  await expect(rowOf(page, person)).toContainText("0 active sessions")
  await theirs.goto("/dashboard")
  await expect(theirs).toHaveURL(/\/login/)
  const mails = await countMails(person.email)
  await submitSignIn(theirs, person.email, person.password)
  // The device is still known, so no code is needed.
  await expect(theirs).toHaveURL(/\/dashboard$/)
  expect(await countMails(person.email)).toBe(mails)
})

test("a super admin makes a person an admin, whom another admin cannot change", async ({ page, newBrowser }) => {
  const person = newUser("Kham")
  const theirs = await newBrowser()
  await register(theirs, person)
  const boss = await registerAs(page, "SUPER_ADMIN")
  await findUser(page, person)
  await act(page, person, "Make admin", "Change role")
  await expect(rowOf(page, person)).toContainText("Admin")

  // The new role counts at once, without signing in again.
  await findUser(theirs, boss)
  await expect(rowOf(theirs, boss)).toContainText("Super admin")
  await expect(rowOf(theirs, boss).getByRole("button")).toHaveCount(0)
  await findUser(theirs, person)
  await expect(rowOf(theirs, person)).toContainText("(you)")
  await expect(rowOf(theirs, person).getByRole("button")).toHaveCount(0)

  await act(page, person, "Make member", "Change role")
  await theirs.goto("/admin/users")
  await expect(theirs.getByRole("heading", { name: "No access" })).toBeVisible()
})

test("the filters narrow the list down, and can be cleared", async ({ page }) => {
  const admin = await registerAs(page, "ADMIN")
  await findUser(page, admin)
  await page.getByRole("combobox", { name: "Filter by role" }).click()
  await page.getByRole("option", { name: "Member" }).click()
  await expect(page.getByText("No users match these filters.")).toBeVisible()

  await page.getByRole("button", { name: "Clear filters" }).click()
  await expect(page.getByPlaceholder("Search name, email or phone")).toHaveValue("")
  await expect(page.getByRole("row").nth(1)).toBeVisible()
})
