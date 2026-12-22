import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
  icon: LucideIcon
  title: string
  subtitle?: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}

/** Card wrapper used by every report section. Never split across printed pages. */
export function ReportSection({ icon: Icon, title, subtitle, aside, className, children }: Props) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-2xl bg-card p-5 text-card-foreground break-inside-avoid print:border print:border-border",
        className,
      )}
    >
      <header className="flex items-start gap-2">
        <Icon className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}

/** Muted line shown when a section has no data for the period. */
export function ReportEmpty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
}
