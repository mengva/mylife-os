import { createSong } from "./helpers/music"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Every saved text of a song is kept, and two of them can be compared.

test.beforeEach(async ({ page }) => {
  await register(page, newUser())
  await createSong(page, "Mekong")
  await page.goto("/music/versions")
})

test("a new version keeps the old one, and comparing shows the changed lines", async ({ page }) => {
  const main = page.getByRole("main")
  await main.getByRole("button", { name: "New version" }).click()
  await expect(main).toContainText("New version based on v1")
  // The open version cannot be changed while writing: that would throw the text away.
  await expect(main.getByRole("button", { name: /^v1/ })).toBeDisabled()
  await main.getByRole("textbox", { name: "Lyrics" }).fill("The words of Mekong\nA second line")
  await main.getByLabel("What changed? (note)").fill("Added a line")
  await main.getByRole("button", { name: "Save version" }).click()

  await expect(main.getByRole("button", { name: /^v2\s*latest$/ })).toHaveAttribute("aria-pressed", "true")
  await expect(main).toContainText("Added a line")
  await main.getByRole("button", { name: "Compare" }).click()
  await main.getByRole("combobox", { name: "Compare with" }).selectOption("1")
  await expect(main).toContainText(/v1 → v2\s*\+1\s*−0/)
  await expect(main).toContainText("Added: A second line")

  await page.reload()
  await main.getByRole("button", { name: /^v1/ }).click()
  await expect(main.getByText("The words of Mekong", { exact: true })).toBeVisible()
  await expect(main).not.toContainText("A second line")
  // The song itself has the newest text.
  await page.goto("/music/songs")
  await page.getByRole("main").getByRole("button").filter({ has: page.getByRole("heading", { name: "Mekong" }) }).click()
  await expect(page.getByRole("dialog", { name: "Mekong" })).toContainText("A second line")
})

test("a version that is cancelled is not saved, and a song can be found by its name", async ({ page }) => {
  await createSong(page, "Luang Prabang")
  await page.goto("/music/versions")
  const main = page.getByRole("main")
  await main.getByPlaceholder("Search songs…").fill("mek")
  await expect(main.getByRole("button", { name: /Luang Prabang/ })).toHaveCount(0)
  await main.getByRole("button", { name: /Mekong\s*1 version/ }).click()

  await main.getByRole("button", { name: "New version" }).click()
  await main.getByRole("textbox", { name: "Lyrics" }).fill("Not this")
  await main.getByRole("button", { name: "Cancel" }).click()
  await expect(main).toContainText("The words of Mekong")
  await expect(main).not.toContainText("Not this")
  await expect(main.getByRole("button", { name: /^v2/ })).toHaveCount(0)
  await main.getByPlaceholder("Search songs…").fill("nothing")
  await expect(main).toContainText("No songs match your search.")
})
