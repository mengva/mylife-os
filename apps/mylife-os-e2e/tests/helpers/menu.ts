import type { Locator, Page } from "@playwright/test"

export const menuLink = (page: Page, name: string): Locator =>
  page.getByRole("complementary").getByRole("link", { name, exact: true })

/** The group of the page that is open is open already, and a click would close it. */
export async function openMenuGroup(page: Page, name: string): Promise<void> {
  const group = page.getByRole("complementary").getByRole("button", { name, exact: true })
  if ((await group.getAttribute("aria-expanded")) !== "true") await group.click()
}
