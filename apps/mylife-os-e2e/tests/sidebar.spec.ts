import type { Page } from "@playwright/test"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

const menuButton = (page: Page, name: string) => page.getByRole("complementary").getByRole("button", { name, exact: true })

test("the sidebar stays collapsed when the page is loaded again, until it is opened", async ({ page }) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (/hydrat|zustand/i.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  const sidebar = page.getByRole("complementary")
  const width = async () => (await sidebar.boundingBox())?.width

  await register(page, newUser())
  await expect.poll(width).toBe(268)
  await menuButton(page, "Collapse").click()
  await expect.poll(width).toBe(72)

  await page.reload()
  await expect(menuButton(page, "Expand")).toBeVisible()
  await expect.poll(width).toBe(72)

  // A group opens the whole sidebar, with the pages of the group.
  await menuButton(page, "Finance").click()
  await expect(sidebar.getByRole("link", { name: "Accounts", exact: true })).toBeVisible()
  await page.reload()
  await expect(menuButton(page, "Collapse")).toBeVisible()
  await expect.poll(width).toBe(268)
  expect(problems).toEqual([])
})
