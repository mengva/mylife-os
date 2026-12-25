"use client"

import { useT } from "next-i18next/client"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { DashboardUpcomingItem } from "../overview.types"
import { dayAndMonth } from "../overview.utils"
import { DashboardEmpty, DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

/** Debts and recurring payments due in the next 30 days. */
export function UpcomingPanel({ items }: { items: DashboardUpcomingItem[] }) {
  const { t } = useT(NS)
  const locale = useAppLocale()

  return (
    <DashboardPanel>
      <DashboardPanelTitle href="/finance/debts">{t("upcoming.title")}</DashboardPanelTitle>
      {items.length === 0 ? (
        <DashboardEmpty>{t("upcoming.empty")}</DashboardEmpty>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const { day, month } = dayAndMonth(item.dueDate, locale)
            const detail =
              item.kind === "debt"
                ? t(`upcoming.${item.direction}`)
                : t("upcoming.recurring", { interval: t(`upcoming.interval.${item.interval}`) })
            return (
              <div
                key={`${item.kind}-${item.id}`}
                className="flex items-center gap-3 border-t border-border pt-3 first:border-0 first:pt-0"
              >
                <div className="w-11 shrink-0 rounded-xl bg-brand-soft py-1.5 text-center">
                  <b className="block text-base leading-4">{day}</b>
                  <small className="text-xs text-muted-foreground">{month}</small>
                </div>
                <div className="min-w-0 flex-1 text-sm font-medium">
                  <span className="block truncate">{item.title}</span>
                  <small className="mt-0.5 block text-xs font-normal text-muted-foreground">{detail}</small>
                </div>
                <b className="shrink-0 text-sm">{formatMoney(item.amount, locale, item.currencyCode)}</b>
              </div>
            )
          })}
        </div>
      )}
    </DashboardPanel>
  )
}
