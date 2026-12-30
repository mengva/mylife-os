import type { Locator, Page } from "@playwright/test"
import { PALETTES } from "../../mylife-os-web/theme/palettes"
import { addTransaction, createAccount, transactionRow } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Text needs a contrast of 4.5 to 1, and large text 3 to 1. palettes.test.ts checks the colors themselves; this
// looks at what the pages make of them.

const PAGES = ["/dashboard", "/finance/transactions", "/finance/accounts", "/daily-life/journal", "/music/library"]

/** The texts that are too weak, e.g. "Coffee: 2.91". */
const findWeakTexts = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    type Color = [number, number, number, number]
    // The browser writes colors in several ways, so it paints them and the test reads the result.
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const read = (color: string): Color => {
      canvas.clearRect(0, 0, 1, 1)
      canvas.fillStyle = color
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data
      return [r!, g!, b!, alpha! / 255]
    }
    const paint = ([r, g, b, alpha]: Color, under: Color): Color => {
      const blend = (top: number, below: number) => top * alpha + below * (1 - alpha)
      return [blend(r, under[0]), blend(g, under[1]), blend(b, under[2]), 1]
    }
    const luminance = (color: Color) => {
      const [r, g, b] = color.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }

    const weak: string[] = []
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join("")
      if (!text || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      if (element.closest(":disabled, .sr-only") || element.getBoundingClientRect().width < 2) continue

      const layers: Color[] = []
      let hasPicture = false
      let brightness = 1
      for (let box: HTMLElement | null = element; box; box = box.parentElement) {
        const style = getComputedStyle(box)
        hasPicture ||= style.backgroundImage !== "none"
        brightness *= Number(/brightness\(([\d.]+)\)/.exec(style.filter)?.[1] ?? 1)
        layers.unshift(read(style.backgroundColor))
        if (layers[0]![3] === 1) break
      }
      const ground = layers.reduce((under, layer) => paint(layer, under), [255, 255, 255, 1] as Color)
      const { color, fontSize, fontWeight } = getComputedStyle(element)
      if (hasPicture) continue

      const [light, dark] = [paint(read(color), ground), ground]
        .map((shown) => luminance(shown.map((value) => Math.min(255, value * brightness)) as Color))
        .sort((a, b) => b - a)
      const ratio = (light! + 0.05) / (dark! + 0.05)
      const size = parseFloat(fontSize)
      const isLarge = size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700)
      if (ratio < (isLarge ? 3 : 4.5)) weak.push(`${text.slice(0, 30)}: ${ratio.toFixed(2)}`)
    }
    return weak
  })

/** Shows the open page in every palette, light and dark, and says which texts are too weak. */
async function weakTextsInEveryPalette(page: Page, where: string): Promise<string[]> {
  // Without the slow change of colors, and with all of a page that fades in.
  await page.addStyleTag({ content: "* { transition: none !important; animation: none !important }" })
  const problems: string[] = []
  for (const palette of Object.keys(PALETTES)) {
    for (const mode of ["light", "dark"]) {
      await page.evaluate(([name, theme]) => {
        document.cookie = `palette=${name};path=/`
        localStorage.setItem("mode", theme!)
        // The script in the page that sets the colors before React starts.
        const script = [...document.scripts].find(({ text }) => text.includes("--p-brand-foreground"))!
        new Function(script.text)()
      }, [palette, mode])
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${mode}\\b`))
      await expect(page.locator("html")).toHaveAttribute("data-palette", palette)
      problems.push(...(await findWeakTexts(page)).map((text) => `${where}, ${palette}, ${mode}: ${text}`))
    }
  }
  return problems
}

test("text can be read in every palette, light and dark", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await page.goto("/finance/accounts")
  await createAccount(page, { name: "Wallet", opening: 500 })
  await page.goto("/finance/transactions")
  await addTransaction(page, { type: "Income", amount: 900, note: "Salary" })
  await addTransaction(page, { type: "Expense", amount: 45, note: "Coffee" })

  const problems: string[] = []
  for (const path of PAGES) {
    await page.goto(path)
    await page.waitForLoadState("networkidle")
    problems.push(...(await weakTextsInEveryPalette(page, path)))
  }
  expect(problems).toEqual([])
})

test("a button can still be read under the mouse", async ({ page }) => {
  test.setTimeout(120_000)
  await register(page, newUser())
  await page.goto("/finance/accounts")
  await createAccount(page, { name: "Wallet", opening: 500 })
  await page.goto("/finance/transactions")
  await addTransaction(page, { type: "Expense", amount: 45, note: "Coffee" })

  const problems: string[] = []
  const hover = async (button: Locator, name: string) => {
    await page.waitForLoadState("networkidle")
    await button.hover()
    problems.push(...(await weakTextsInEveryPalette(page, name)))
    // Still there: nothing else came between the mouse and the button.
    expect(await button.evaluate((element) => element.matches(":hover")), name).toBe(true)
  }

  await hover(page.getByRole("main").getByRole("button", { name: "New transaction" }), "main button")
  await hover(page.getByRole("banner").getByRole("link", { name: "New transaction" }), "button in the top bar")
  await transactionRow(page, "Coffee").getByRole("button", { name: "Delete" }).click()
  await hover(page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "Delete" }), "delete button")
  await page.goto("/music/library")
  await hover(page.getByRole("main").getByRole("button", { pressed: false }).filter({ hasText: /\d/ }).first(), "music filter")
  await page.goto("/daily-life/journal")
  await hover(page.getByRole("main").getByRole("button", { name: "Write today" }), "button of the journal")
  expect(problems).toEqual([])
})
