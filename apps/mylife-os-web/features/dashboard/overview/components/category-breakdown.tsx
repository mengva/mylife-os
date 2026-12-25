"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { categoryColorClass } from "@/components/finance/category-color"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { CATEGORY_FALLBACK_BAR, NS } from "../overview.constants"
import type { DashboardCategory } from "../overview.types"
import { share } from "../overview.utils"
import { DashboardEmpty, DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

/** Largest spending categories in the period. */
export function CategoryBreakdown({ categories, currencyCode }: { categories: DashboardCategory[]; currencyCode: string }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const total = categories.reduce((sum, c) => sum + c.amount, 0)

  return (
    <DashboardPanel className="border border-border bg-tint shadow-none">
      <DashboardPanelTitle href="/finance/categories">{t("categories.title")}</DashboardPanelTitle>
      {categories.length === 0 ? (
        <DashboardEmpty>{t("categories.empty")}</DashboardEmpty>
      ) : (
        <div className="space-y-4">
          {categories.map((category, index) => {
            const label = category.isOther
              ? t("categories.other")
              : category.name ?? t("categories.uncategorized")
            const bar = category.isOther
              ? "bg-muted-foreground"
              : category.color
                ? categoryColorClass(category.color).dot
                : CATEGORY_FALLBACK_BAR[index % CATEGORY_FALLBACK_BAR.length]
            return (
              <div key={category.id ?? (category.isOther ? "other" : `none-${index}`)}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{label}</span>
                  <b className="shrink-0 font-semibold">{formatMoney(category.amount, locale, currencyCode)}</b>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-border">
                  <span
                    className={cn("block h-full rounded-full", bar)}
                    style={{ width: `${share(category.amount, total)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </DashboardPanel>
  )
}
