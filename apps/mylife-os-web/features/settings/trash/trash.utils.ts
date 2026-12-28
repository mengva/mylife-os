import type { Locale } from "@workspace/shared/locale/common"
import { formatMoney } from "@/lib/finance/finance-format"
import type { TrashItem, TrashTranslate } from "./trash.types"
import { formatDateTime, formatMomentDay, formatDateOnly } from "@/lib/dates/dates"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"
import { formatDuration } from "@/lib/music/music-format"

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days until the item is removed for good; 0 when that is today. */
export const daysLeft = (expiresAt: string, now = Date.now()) => {
  const left = new Date(expiresAt).getTime() - now
  return left < DAY_MS ? 0 : Math.ceil(left / DAY_MS)
}

export { formatDateTime }

/** A budget month, e.g. "December 2026". */
export const formatMonth = (year: number, month: number, locale: Locale) =>
  createDateFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1))
  )

const joinParts = (parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ")

/** Main line of an item: what the user would recognise it by. */
export const itemTitle = (item: TrashItem, t: TrashTranslate, locale: Locale): string => {
  switch (item.entity) {
    case "journalDay":
      return item.summary.title || t("untitled")
    case "transaction":
      return `${t(`type.${item.summary.type}`)} · ${formatMoney(item.summary.amount, locale, item.summary.currencyCode)}`
    case "transfer": {
      const { summary } = item
      const sent = formatMoney(summary.amount, locale, summary.fromCurrencyCode)
      if (summary.toAmount === null || summary.toCurrencyCode === summary.fromCurrencyCode) return sent
      return `${sent} → ${formatMoney(summary.toAmount, locale, summary.toCurrencyCode)}`
    }
    case "account":
      return item.summary.name
    case "category":
      return item.summary.name
    case "debt": {
      const { summary } = item
      const who = t(`debtDirection.${summary.direction}`, { name: summary.personName })
      return summary.title ? `${summary.title} · ${who}` : who
    }
    case "savingsGoal":
      return item.summary.title
    case "activity":
      return item.summary.title
    case "goal":
      return item.summary.title
    case "habit":
      return item.summary.name
    case "learning":
      return item.summary.title
    case "categoryBudget":
      return t("budgetLine", {
        category: item.summary.categoryName,
        amount: formatMoney(item.summary.plannedAmount, locale, item.summary.currencyCode),
      })
    case "debtPayment": {
      const { summary } = item
      const who = t(`paymentTo.${summary.direction}`, { name: summary.personName })
      return `${who} · ${formatMoney(summary.amount, locale, summary.currencyCode)}`
    }
    case "savingsContribution": {
      const { summary } = item
      const label = t(summary.amount < 0 ? "contributionWithdrawal" : "contributionDeposit", { goal: summary.goalTitle })
      return `${label} · ${formatMoney(Math.abs(summary.amount), locale, summary.currencyCode)}`
    }
    case "recurringExpense":
      return `${item.summary.title} · ${formatMoney(item.summary.amount, locale, item.summary.currencyCode)}`
    case "song":
      return item.summary.title
    case "playlist":
      return item.summary.name
    case "audio":
      return item.summary.title
    case "contact":
      return item.summary.name
    case "receipt":
      return item.summary.fileName
    case "galleryItem":
      return item.summary.caption || item.summary.fileName
  }
}

/** Second line: the details that tell two similar items apart. */
export const itemDetails = (item: TrashItem, t: TrashTranslate, locale: Locale): string => {
  switch (item.entity) {
    case "journalDay":
      return joinParts([formatDateOnly(item.summary.date), item.summary.excerpt])
    case "transaction": {
      const { summary } = item
      return joinParts([
        formatDateOnly(summary.date),
        summary.accountName,
        summary.categoryName ?? t("noCategory"),
        summary.note,
      ])
    }
    case "transfer": {
      const { summary } = item
      return joinParts([
        formatDateOnly(summary.date),
        `${summary.fromAccountName} → ${summary.toAccountName}`,
        summary.note,
      ])
    }
    case "account": {
      const { summary } = item
      return joinParts([
        t(`accountType.${summary.type}`),
        summary.currencyCode,
        t("openingBalance", { amount: formatMoney(summary.openingBalance, locale, summary.currencyCode) }),
      ])
    }
    case "category":
      return joinParts([
        t(`type.${item.summary.type}`),
        t("categoryTransactions", { count: item.summary.transactionCount }),
      ])
    case "debt": {
      const { summary } = item
      return joinParts([
        t("debtPaid", {
          paid: formatMoney(summary.paidAmount, locale, summary.currencyCode),
          total: formatMoney(summary.principalAmount, locale, summary.currencyCode),
        }),
        summary.paymentCount > 0 && t("debtPayments", { count: summary.paymentCount }),
      ])
    }
    case "savingsGoal": {
      const { summary } = item
      return joinParts([
        t("savingsSaved", {
          saved: formatMoney(summary.savedAmount, locale, summary.currencyCode),
          target: formatMoney(summary.targetAmount, locale, summary.currencyCode),
        }),
        summary.targetDate && t("savingsTargetDate", { date: formatDateOnly(summary.targetDate) }),
      ])
    }
    case "activity": {
      const { summary } = item
      return joinParts([
        summary.isAllDay
          ? `${formatMomentDay(summary.startAt)} · ${t("allDay")}`
          : formatDateTime(summary.startAt, locale),
        summary.categoryName,
        summary.location,
      ])
    }
    case "goal": {
      const { summary } = item
      return joinParts([
        t(`goalStatus.${summary.status}`),
        t("goalProgress", { progress: summary.progress }),
        summary.targetDate && t("goalTargetDate", { date: formatDateOnly(summary.targetDate) }),
      ])
    }
    case "habit":
      return joinParts([
        t(`habitFrequency.${item.summary.frequency}`),
        t("habitDays", { count: item.summary.logCount }),
      ])
    case "learning": {
      const { summary } = item
      return joinParts([
        formatMomentDay(summary.learnedAt),
        summary.topic,
        summary.durationMinutes !== null && t("learningMinutes", { count: summary.durationMinutes }),
      ])
    }
    case "categoryBudget":
      return t("budgetMonth", { month: formatMonth(item.summary.year, item.summary.month, locale) })
    case "debtPayment":
      return joinParts([formatDateOnly(item.summary.paidAt), item.summary.accountName])
    case "savingsContribution":
      return joinParts([formatDateOnly(item.summary.contributedAt), item.summary.note])
    case "recurringExpense": {
      const { summary } = item
      return joinParts([
        t(`type.${summary.type}`),
        t(`recurringInterval.${summary.interval}`),
        summary.endDate && t("recurringEndDate", { date: formatDateOnly(summary.endDate) }),
      ])
    }
    case "song": {
      const { summary } = item
      return joinParts([
        summary.genre,
        t("songVersions", { count: summary.versionCount }),
        summary.audioCount > 0 && t("songAudios", { count: summary.audioCount }),
      ])
    }
    case "playlist":
      return t("playlistTracks", { count: item.summary.trackCount })
    case "audio": {
      const { summary } = item
      return joinParts([summary.songTitle, summary.durationSeconds !== null && formatDuration(summary.durationSeconds)])
    }
    case "contact": {
      const { summary } = item
      return joinParts([
        summary.nickname,
        summary.phone,
        summary.debtCount > 0 && t("contactDebts", { count: summary.debtCount }),
      ])
    }
    case "receipt": {
      const { summary } = item
      return joinParts([
        `${t(`type.${summary.type}`)} ${formatMoney(summary.amount, locale, summary.currencyCode)}`,
        summary.note,
        formatDateOnly(summary.date),
      ])
    }
    case "galleryItem": {
      const { summary } = item
      return joinParts([
        t(summary.kind === "VIDEO" ? "galleryVideo" : "galleryPhoto"),
        summary.caption && summary.fileName,
        formatMomentDay(summary.takenAt),
      ])
    }
  }
}
