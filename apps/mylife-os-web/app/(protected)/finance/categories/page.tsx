"use client"

import { Tags, ChartNoAxesCombined, Wallet, CreditCard } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceCategoriesPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  const categories = [
    { label: "Food & dining", amount: "1,820,000", percent: 70, color: "bg-expense" },
    { label: "Transport", amount: "940,000", percent: 48, color: "bg-needs" },
    { label: "Bills & utilities", amount: "780,000", percent: 39, color: "bg-health" },
    { label: "Personal", amount: "620,000", percent: 32, color: "bg-wants" },
    { label: "Entertainment", amount: "350,000", percent: 18, color: "bg-brand" },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.categories")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <div key={category.label} className="rounded-lg border border-border bg-surface p-4 flex items-start gap-3">
            <span className={`size-4 ${category.color}`} />
            <div className="flex-1">
              <h3 className="font-medium">{category.label}</h3>
              <p className="text-sm text-muted-foreground">{t("general.spentThisPeriod")}: {category.amount}</p>
            </div>
            <span className="mt-2 text-xs text-muted-foreground">{category.percent}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}