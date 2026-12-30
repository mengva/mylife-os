import { readdirSync } from "node:fs"
import { dirname, resolve, sep } from "node:path"
import type { Page } from "@playwright/test"
import { WEB_URL } from "../src/settings"
import { addTransaction, createAccount } from "./helpers/finance"
import { expect, resetRateLimits, test } from "./helpers/test"
import { giveRole, newUser, register } from "./helpers/users"

// Opens every page in every language on a narrow phone. It finds the pages itself, so a new one is
// tested without a change here.

test.use({ viewport: { width: 375, height: 812 } })

const ROUTES = resolve(import.meta.dirname, "../../mylife-os-web/app")
const pagesIn = (group: string): string[] =>
  readdirSync(resolve(ROUTES, group), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(`${sep}page.tsx`))
    .map((file) => `/${dirname(file).split(sep).join("/")}`)
    .sort()

const [ADMIN_PAGES, MEMBER_PAGES] = [true, false].map((isAdmin) =>
  pagesIn("(protected)").filter((path) => path.startsWith("/admin") === isAdmin)
) as [string[], string[]]
/** The code page follows a step on the sign-in page. */
const GUEST_PAGES = ["/", ...pagesIn("(auth)").filter((path) => path !== "/login-otp")]

/** A letter that only this language uses here; English has none to look for. */
const LANGUAGES = { lo: /[\u0E80-\u0EFF]/, en: null, th: /[\u0E00-\u0E7F]/, zh: /[\u4E00-\u9FFF]/ }

/** What is wrong with the page that is open now. */
const findProblems = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const problems: string[] = []
    const heading = document.querySelector("h1, h2")
    if (!heading?.textContent?.trim()) problems.push("has no heading")
    // One title for each page, also for a screen reader. The title in the bar at the top is none.
    const titles = document.querySelectorAll("h1").length
    if (titles !== 1) problems.push(`has ${titles} main titles`)
    // The page scrolls in a box of its own, so the document alone never looks too wide.
    for (let box = heading?.parentElement; box; box = box.parentElement) {
      const extra = box.scrollWidth - box.clientWidth
      if (extra > 0 && box.clientWidth > 0) problems.push(`<${box.tagName.toLowerCase()}> is ${extra} px too wide`)
    }
    for (const input of document.querySelectorAll<HTMLInputElement>("input[type=search], input[placeholder]")) {
      const { width } = input.getBoundingClientRect()
      if (width > 0 && width < 120) problems.push(`the field "${input.placeholder}" is only ${Math.round(width)} px wide`)
    }
    for (const figure of document.querySelectorAll<HTMLElement>("b.truncate")) {
      if (figure.scrollWidth > figure.clientWidth) problems.push(`cuts off "${figure.innerText}"`)
    }
    // A text that is missing shows its key, e.g. "stats.income".
    const keys = document.body.innerText.match(/^[a-z][a-zA-Z]*(\.[a-zA-Z][\w-]*)+$/gm)
    if (keys) problems.push(`shows text keys: ${keys.join(", ")}`)
    return problems
  })

for (const [language, letter] of Object.entries(LANGUAGES)) {
  test(`every page works on a phone in "${language}"`, async ({ page, context }) => {
    test.setTimeout(240_000)
    const problems: string[] = []
    /** Title in the tab of the browser -> the page that has it. */
    const titles = new Map<string, string>()
    let current = ""
    const report = (problem: string) => problems.push(`${current}: ${problem}`)
    page.on("pageerror", (error) => report(`error "${error.message}"`))
    page.on("console", (message) => {
      if (message.type() === "error") report(`console "${message.text().slice(0, 300)}"`)
    })
    page.on("response", (response) => {
      if (response.status() >= 400) report(`answer ${response.status()} for ${new URL(response.url()).pathname}`)
    })

    const useLanguage = (value: string) => context.addCookies([{ name: "NEXT_LOCALE", value, url: WEB_URL }])
    const visit = async (paths: string[]) => {
      for (const path of paths) {
        current = path
        await resetRateLimits()
        await page.goto(path)
        await page.waitForLoadState("networkidle")
        await expect(page.locator("html")).toHaveAttribute("lang", language)
        if (letter) await expect(page.locator("body")).toContainText(letter)
        // A page that only leads to one below it is fine; the sign-in page is not.
        const { pathname } = new URL(page.url())
        if (pathname !== path && !pathname.startsWith(`${path}/`)) report(`leads to ${pathname}`)
        ;(await findProblems(page)).forEach(report)
        const title = await page.title()
        const other = titles.get(title)
        if (other && other !== pathname) report(`has the same title as ${other}, "${title}"`)
        titles.set(title, pathname)
      }
    }

    await useLanguage(language)
    await visit(GUEST_PAGES)

    // Lists with something in them show more than empty ones.
    await useLanguage("en")
    current = "preparation"
    const user = newUser()
    await register(page, user)
    await createAccount(page, { name: "Wallet", opening: 1_000_000 })
    await page.goto("/finance/transactions")
    await addTransaction(page, { amount: 120_000, note: "Market" })

    await useLanguage(language)
    await visit(MEMBER_PAGES)
    current = "becoming an administrator"
    await giveRole(page, user, "ADMIN")
    await visit(ADMIN_PAGES)
    expect(problems).toEqual([])
  })
}
