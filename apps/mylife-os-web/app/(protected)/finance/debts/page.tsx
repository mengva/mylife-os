"use client"

import { CreditCard, Calendar, Flame, Shield, Wallet } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceDebtsPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  const debts = [
    { name: "Loan to Noy", amount: "₭ 1,500,000", due: "04 Dec 2024", interest: "5%", status: "active" },
    { name: "Phone Plan", amount: "₭ 150,000", due: "10 Dec 2024", interest: "0%", status: "recurring" },
    { name: "Savings Transfer", amount: "₭ 2,000,000", due: "15 Dec 2024", interest: "0%", status: "recurring" },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.debts")}</h1>
      <div className="space-y-4">
        {debts.map((debt, index) => (
          <div key={index} className="rounded-lg border border-border bg-surface p-4 flex items-start gap-3">
            <CreditCard className="size-4 mt-1" />
            <div className="flex-1">
              <h3 className="font-medium">{debt.name}</h3>
              <p className="text-sm text-muted-foreground">{t("general.dueDate")}: {debt.due}</p>
              <p className="text-sm text-muted-foreground">{t("general.interestRate")}: {debt.interest}</p>
            </div>
            <span className="mt-2 text-sm {debt.status === 'active' ? 'text-brand' : 'text-muted-foreground'}">{debt.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}