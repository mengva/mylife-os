import type { Locale } from "@workspace/shared/locale/common"
import { formatDateOnly, formatMoney } from "@/lib/finance/finance-format"
import type { TrashItem, TrashTranslate } from "./trash.types"
import { createDateFormat } from "@/lib/i18n/intl-format"

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days until the item is removed for good; 0 when that is today. */
export const daysLeft = (expiresAt: string, now = Date.now()) => {
  const left = new Date(expiresAt).getTime() - now
  return left < DAY_MS ? 0 : Math.ceil(left / DAY_MS)
}

export const formatDateTime = (iso: string, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso)
  )

/** A timestamp shown as the local day, e.g. "Dec 24, 2026". */
export const formatLocalDate = (iso: string, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium" }).format(new Date(iso))

/** A budget month, e.g. "December 2026". */
export const formatMonth = (year: number, month: number, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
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
  }
}

/** Second line: the details that tell two similar items apart. */
export const itemDetails = (item: TrashItem, t: TrashTranslate, locale: Locale): string => {
  switch (item.entity) {
    case "journalDay":
      return joinParts([formatDateOnly(item.summary.date, locale), item.summary.excerpt])
    case "transaction": {
      const { summary } = item
      return joinParts([
        formatDateOnly(summary.date, locale),
        summary.accountName,
        summary.categoryName ?? t("noCategory"),
        summary.note,
      ])
    }
    case "transfer": {
      const { summary } = item
      return joinParts([
        formatDateOnly(summary.date, locale),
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
        summary.targetDate && t("savingsTargetDate", { date: formatDateOnly(summary.targetDate, locale) }),
      ])
    }
    case "activity": {
      const { summary } = item
      return joinParts([
        summary.isAllDay
          ? `${formatLocalDate(summary.startAt, locale)} · ${t("allDay")}`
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
        summary.targetDate && t("goalTargetDate", { date: formatDateOnly(summary.targetDate, locale) }),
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
        formatLocalDate(summary.learnedAt, locale),
        summary.topic,
        summary.durationMinutes !== null && t("learningMinutes", { count: summary.durationMinutes }),
      ])
    }
    case "categoryBudget":
      return t("budgetMonth", { month: formatMonth(item.summary.year, item.summary.month, locale) })
    case "debtPayment":
      return joinParts([formatDateOnly(item.summary.paidAt, locale), item.summary.accountName])
    case "savingsContribution":
      return joinParts([formatDateOnly(item.summary.contributedAt, locale), item.summary.note])
    case "recurringExpense": {
      const { summary } = item
      return joinParts([
        t(`type.${summary.type}`),
        t(`recurringInterval.${summary.interval}`),
        summary.endDate && t("recurringEndDate", { date: formatDateOnly(summary.endDate, locale) }),
      ])
    }
  }
}
