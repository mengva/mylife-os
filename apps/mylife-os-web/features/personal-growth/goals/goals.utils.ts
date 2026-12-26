import { resolveLocale } from "@workspace/shared/locale/common"
import { Goal } from "./goals.types"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"

export const dateLocale = (lng?: string) => intlLocale(resolveLocale(lng), "en-GB")

// "2026-11-29T00:00:00.000Z" -> "2026-11-29" (value for <input type="date">)
export const toDateInput = (v?: string | null) => (v ? v.slice(0, 10) : "")

// Whole days from today (local date) to the given date. Negative = in the past.
export function daysUntil(v: string) {
    const [y, m, d] = v.slice(0, 10).split("-").map(Number)
    if (y && m && d) {
        const n = new Date()
        return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000)
    }
    return;
}

export const isOverdue = (g: Goal) => {
    if (!g || !g.targetDate) return;
    const dayUntil = daysUntil(g.targetDate);
    if (!dayUntil) return;
    return !!g.targetDate && g.status !== "COMPLETED" && g.status !== "CANCELLED" && dayUntil < 0
}


export function formatDate(v: string | null | undefined, locale: string) {
    if (!v) return "—"
    return createDateFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${v.slice(0, 10)}T00:00:00Z`)
    )
}
