import type { Page } from "@playwright/test"
import { FAKES_URL } from "../../src/settings"
import { expect } from "./test"
import type { User } from "./users"

/** Restores an item on the trash page, and checks that it is no longer there. */
export async function restoreFromTrash(page: Page, title: string): Promise<void> {
  await page.goto("/settings/trash")
  const row = page.getByRole("main").getByRole("listitem").filter({ hasText: title })
  await row.getByRole("button", { name: "Restore" }).click()
  await expect(row).toHaveCount(0)
}

/** From now on nothing of this person can be put in the trash: the database refuses the copy. */
export async function refuseTrash(user: User): Promise<void> {
  const answer = await fetch(`${FAKES_URL}/trash-failure?${new URLSearchParams({ email: user.email })}`)
  if (!answer.ok) throw new Error(await answer.text())
}
