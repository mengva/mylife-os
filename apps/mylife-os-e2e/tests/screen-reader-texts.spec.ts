import type { Page } from "@playwright/test"
import { WEB_URL } from "../src/settings"
import { accountCard, createAccount } from "./helpers/finance"
import { expect, test } from "./helpers/test"
import { newUser, register } from "./helpers/users"

// Names that only a screen reader says: nobody sees it when one of them is left in English.

const NAMES = {
  lo: { home: "ໜ້າຫຼັກ MyLife OS", loading: "ກຳລັງໂຫຼດ", close: "ປິດ", months: ["ເດືອນກ່ອນ", "ເດືອນຖັດໄປ"], shortcuts: "ໄປຢ່າງໄວ" },
  th: { home: "หน้าหลัก MyLife OS", loading: "กำลังโหลด", close: "ปิด", months: ["เดือนก่อนหน้า", "เดือนถัดไป"], shortcuts: "ลิงก์ด่วน" },
  zh: { home: "MyLife OS 首页", loading: "正在加载", close: "关闭", months: ["上个月", "下个月"], shortcuts: "快捷链接" },
} as const

/** Goes on after a wrong name, so that one run shows all of them. */
const expectName = expect.configure({ soft: true, timeout: 5000 })

/** The X of the window that is open: the only button in it with an icon and no visible text. */
const closeButton = (page: Page) =>
  page.getByRole("dialog").or(page.getByRole("alertdialog")).locator("button").filter({ has: page.locator("svg + .sr-only") })

for (const [language, names] of Object.entries(NAMES)) {
  test(`a screen reader hears no English in "${language}"`, async ({ page, newBrowser }) => {
    const guest = await newBrowser()
    await guest.context().addCookies([{ name: "NEXT_LOCALE", value: language, url: WEB_URL }])
    await guest.goto("/login")
    await expectName(guest.locator(".brand-logo")).toHaveAccessibleName(names.home)

    await register(page, newUser())
    await createAccount(page, { name: "Wallet", opening: 1000 })

    // The language changes while the app is open, without loading the page again. First every request is answered:
    // each answer writes the language it was asked in back to the cookie.
    await page.waitForLoadState("networkidle")
    await page.locator("header button").filter({ has: page.locator("[lang]") }).click()
    await page.getByRole("menuitem").filter({ has: page.locator(`[lang="${language}"]`) }).click()
    await expect(page.locator("html")).toHaveAttribute("lang", language)

    // A window with a form, and a question: they come from two libraries.
    await page.getByRole("main").getByRole("button").first().click()
    await expect(page.locator('[data-slot="dialog-close"]')).toBeVisible()
    await expectName(closeButton(page)).toHaveAccessibleName(names.close)
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toBeHidden()
    await accountCard(page, "Wallet").getByRole("button").last().click()
    await expect(page.locator('[data-slot="dialog-close"]')).toHaveCount(0)
    await expectName(closeButton(page)).toHaveAccessibleName(names.close)

    // The journal waits for its entries, so the loading bar stays.
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    await page.route(/journal/, async (route) => {
      if (/trpc|\/api\//.test(route.request().url())) await released
      await route.fallback().catch(() => undefined)
    })
    await page.goto("/daily-life/journal")
    await expectName(page.getByRole("main").getByRole("progressbar")).toHaveAccessibleName(names.loading)
    release()
    for (const month of names.months) await expectName(page.getByRole("button", { name: month, exact: true })).toBeVisible()

    await page.goto("/there-is-no-such-page")
    await expectName(page.getByRole("navigation", { name: names.shortcuts, exact: true })).toBeVisible()
  })
}
