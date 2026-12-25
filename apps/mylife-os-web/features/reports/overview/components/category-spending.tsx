"use client"

import { Tags } from "lucide-react"
import { useT } from "next-i18next/client"
import { categoryColorClass } from "@/components/finance/category-color"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportCategorySpend } from "../overview.types"
import { share } from "../overview.utils"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

export function CategorySpending({ categories, currencyCode }: { categories: ReportCategorySpend[]; currencyCode: string }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const total = categories.reduce((sum, c) => sum + c.amount, 0)
  const largest = Math.max(...categories.map((c) => c.amount), 0)

  return (
    <ReportSection icon={Tags} title={t("categories.title")} subtitle={t("categories.subtitle")}>
      {categories.length === 0 ? (
        <ReportEmpty>{t("categories.empty")}</ReportEmpty>
      ) : (
        <div className="space-y-3">
          {categories.map((category, i) => {
            const color = category.isOther
              ? { dot: "bg-muted-foreground" }
              : categoryColorClass(category.color)
            const label = category.isOther
              ? t("categories.other")
              : category.name ?? t("categories.uncategorised")
            return (
              <ReportBarRow
                key={category.id ?? `row-${i}`}
                label={label}
                value={`${formatMoney(category.amount, locale, currencyCode)} · ${share(category.amount, total)}%`}
                percent={share(category.amount, largest)}
                barClass={color.dot}
                dotClass={color.dot}
              />
            )
          })}
        </div>
      )}
    </ReportSection>
  )
}
