import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

interface Props {
  icon: LucideIcon
  title: string
  action?: ReactNode
}

export function FinanceEmptyState({ icon: Icon, title, action }: Props) {
  return (
    <div className="col-span-full flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <p className="text-muted-foreground">{title}</p>
      {action}
    </div>
  )
}
