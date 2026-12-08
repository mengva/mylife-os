"use client"

import { PiggyBank, Calendar, Flame, Shield } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceSavingsPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  const savingsGoals = [
    { name: "Emergency Fund", target: "₭ 5,000,000", current: "₭ 2,150,000", percent: 43 },
    { name: "Vacation", target: "₭ 3,000,000", current: "₭ 1,200,000", percent: 40 },
    { name: "New Car", target: "₭ 15,000,000", current: "₭ 0", percent: 0 },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.savings")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {savingsGoals.map((goal, index) => (
          <div key={index} className="rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center gap-3 mb-3">
              <PiggyBank className="size-4 text-brand" />
              <div>
                <h3 className="font-medium">{goal.name}</h3>
                <p className="text-sm text-muted-foreground">Savings goal</p>
              </div>
            </div>
            <div className="bg-surface/50 rounded-full h-2 w-full">
              <div className={`h-full w-full ${goal.percent > 0 ? `w-[${goal.percent}%]` : 'width:0%'}`} />
            </div>
            <div className="mt-2 flex justify-between text-xs">
              <span>{goal.current} / {goal.target}</span>
              <span>{goal.percent}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}