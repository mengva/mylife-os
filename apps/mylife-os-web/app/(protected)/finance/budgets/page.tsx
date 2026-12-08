"use client"

import { ChartNoAxesCombined, Flame, Wallet, PiggyBank } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceBudgetsPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  const budgetData = [
    { name: "Needs", amount: "4,500,000", percent: 42, color: "bg-needs" },
    { name: "Wants", amount: "3,000,000", percent: 28, color: "bg-wants" },
    { name: "Savings", amount: "2,500,000", percent: 30, color: "bg-savings" },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.budgets")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {budgetData.map((budget) => (
          <div key={budget.name} className="rounded-full h-64 w-64 mx-auto flex flex-col items-center justify-center">
            <span className={`w-[${budget.percent}%] h-full rounded-full ${budget.color}`} />
            <div className="mt-4">
              <h3 className="font-medium mb-1">{budget.name}</h3>
              <p className="text-3xl font-semibold">{budget.amount}</p>
              <p className="text-sm text-muted-foreground">{t("general.ofBudget")}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}