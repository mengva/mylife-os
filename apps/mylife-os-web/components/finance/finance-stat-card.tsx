import type { LucideIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export type FinanceTone = "brand" | "income" | "expense" | "savings" | "needs" | "wants"

const TONE_CLASS: Record<FinanceTone, string> = {
  brand: "bg-primary/10 text-primary",
  income: "bg-income/15 text-income",
  expense: "bg-expense/15 text-expense",
  savings: "bg-savings/15 text-savings",
  needs: "bg-needs/15 text-needs",
  wants: "bg-wants/15 text-wants",
}

interface Props {
  icon: LucideIcon
  label: string
  /** Several values (a total per currency) are written under each other. */
  value: string | string[]
  hint?: string
  tone?: FinanceTone
}

export function FinanceStatCard({ icon: Icon, label, value, hint, tone = "brand" }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 text-card-foreground">
      <div className={cn("grid size-10 shrink-0 place-items-center rounded-xl", TONE_CLASS[tone])}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <small className="block text-muted-foreground">{label}</small>
        {[value].flat().map((text) => (
          <b key={text} className="block truncate text-lg font-bold leading-tight tabular-nums">
            {text}
          </b>
        ))}
        {hint && <small className="block truncate text-xs text-muted-foreground">{hint}</small>}
      </div>
    </div>
  )
}
