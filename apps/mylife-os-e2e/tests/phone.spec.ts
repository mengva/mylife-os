import type { Page } from "@playwright/test"
import { PALETTES } from "../../mylife-os-web/theme/palettes"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

test.use({ viewport: { width: 375, height: 812 } })

test("a phone shows several of the goal filters beside each other", async ({ page }) => {
  await register(page, newUser())
  await page.goto("/personal-growth/goals")
  const filters = page.locator("main button[aria-pressed]")
  for (const filter of [filters.nth(0), filters.nth(1), filters.nth(2)]) await expect(filter).toBeInViewport({ ratio: 0.99 })
  await filters.nth(1).click()
  await expect(filters.nth(1)).toHaveAttribute("aria-pressed", "true")
})

/** The color behind the profile button, and the accent color of the palette, written the same way. */
const profileColors = (page: Page) =>
  page.getByRole("button", { name: "Open profile menu" }).evaluate((button) => {
    const probe = document.createElement("i")
    probe.style.backgroundColor = "var(--p-accent2)"
    button.append(probe)
    const colors = { button: getComputedStyle(button).backgroundColor, accent: getComputedStyle(probe).backgroundColor }
    probe.remove()
    return colors
  })

test("the profile button has the accent color of every palette, light and dark", async ({ page }) => {
  await register(page, newUser())
  for (const palette of Object.keys(PALETTES)) {
    for (const mode of ["light", "dark"]) {
      await page.evaluate(([p, m]) => {
        document.cookie = `palette=${p};path=/`
        localStorage.setItem("palette", p!)
        localStorage.setItem("mode", m!)
      }, [palette, mode])
      await page.goto("/settings/trash")
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${mode}\\b`))
      await expect(page.locator("html")).toHaveAttribute("data-palette", palette)
      await expect(async () => {
        const { button, accent } = await profileColors(page)
        expect(button, `${palette}, ${mode}`).toBe(accent)
      }).toPass({ timeout: 5_000 })
    }
  }
})
