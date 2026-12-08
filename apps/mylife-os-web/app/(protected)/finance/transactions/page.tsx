"use client"

import { Flame, Fuel, Utensils, Wifi } from "lucide-react"
import { useT } from "next-i18next/client"

export default function FinanceTransactionsPage() {
  const { t } = useT("app/layout/translation.sidebar")

  const transactions = [
    { title: "Lunch at Khop Chai Deu", detail: "Food · Cash", amount: "-185,000", icon: Utensils },
    { title: "Freelance project", detail: "Income · BCEL One", amount: "+4,500,000", icon: Flame },
    { title: "Fuel", detail: "Transport · Cash", amount: "-240,000", icon: Fuel },
    { title: "Internet bill", detail: "Bills · BCEL One", amount: "-220,000", icon: Wifi },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.transactions")}</h1>
      <div className="space-y-4">
        {transactions.map(({ title, detail, amount, icon: Icon }) => (
          <div key={title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">{<Icon />}</span>
            <div className="min-w-0 flex-1 text-sm font-medium">{title}<small className="mt-0.5 block text-xs font-normal text-muted-foreground">{detail}</small></div>
            <b className="text-ink">{amount}</b>
          </div>
        ))}
      </div>
    </div>
  )
}