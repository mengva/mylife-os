"use client"

import { Wallet, CreditCard, Bank, Shield, ArrowRight } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function FinanceAccountsPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  const accounts = [
    { name: "BCEL Savings", type: "savings", balance: "₭ 5,200,000", color: "bg-expense" },
    { name: "BCEL Checking", type: "checking", balance: "₭ 3,150,000", color: "bg-needs" },
    { name: "Cash", type: "cash", balance: "₭ 890,000", color: "bg-health" },
  ]

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.accounts")}</h1>
      <div className="space-y-4">
        {accounts.map((account, index) => (
          <div key={index} className="rounded-lg border border-border bg-surface p-4 hover:bg-brand-soft transition-colors">
            <div className="flex items-center gap-3">
              <span className="size-6">{account.name}</span>
              <span className="ml-auto text-sm text-muted-foreground">{account.type}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Balance</span>
              <span className="text-xl font-semibold text-brand">{account.balance}</span>
            </div>
            <ArrowRight className="size-4 text-muted-foreground ml-auto opacity-50" />
          </div>
        ))}
      </div>
    </div>
  )
}