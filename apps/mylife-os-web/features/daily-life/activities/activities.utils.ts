import { resolveLocale } from "@workspace/shared/locale/common"
import { ACTIVITY_CATEGORY_COLORS } from "@workspace/shared/schema/daily-life"
import { intlLocale } from "@/lib/i18n/intl-format"

export const pad = (n: number) => String(n).padStart(2, "0")

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const parseISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number)
  if (y && m && d) {
    return new Date(y, m - 1, d)
  }
  return;
}

export const addDays = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

export const startOfWeek = (d: Date, weekStartsOn = 1) =>
  addDays(d, -((d.getDay() - weekStartsOn + 7) % 7))

export const dateLocale = (lng?: string) => intlLocale(resolveLocale(lng), "en-GB")

export const timeOf = (iso: string) => {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const dateOf = (iso: string) => toISODate(new Date(iso))

// Local date + "HH:mm" -> ISO string
export const combine = (date: string, time: string) =>
  new Date(`${date}T${time || "00:00"}:00`).toISOString()

const COLOR_TOKENS: readonly string[] = ACTIVITY_CATEGORY_COLORS

/**
 * CSS colour of a category. Colours are theme token names ("brand", "needs", ...)
 * rendered through the theme variables, so they follow the active palette and
 * light / dark mode.
 */
export const categoryColor = (color: string | null | undefined) =>
  color && COLOR_TOKENS.includes(color) ? `var(--color-${color})` : "var(--primary)"
