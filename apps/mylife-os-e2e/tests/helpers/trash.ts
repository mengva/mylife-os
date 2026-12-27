import type { Page } from "@playwright/test"
import { expect } from "./test"

/** Restores an item on the trash page, and checks that it is no longer there. */
export async function restoreFromTrash(page: Page, title: string): Promise<void> {
  await page.goto("/settings/trash")
  const row = page.getByRole("main").getByRole("listitem").filter({ hasText: title })
  await row.getByRole("button", { name: "Restore" }).click()
  await expect(row).toHaveCount(0)
}

/** Some pages ask with the browser's own question before they delete: answer yes. */
export const acceptQuestions = (page: Page) => page.on("dialog", (dialog) => dialog.accept())
