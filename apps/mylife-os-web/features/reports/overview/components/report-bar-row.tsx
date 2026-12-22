import type { ReactNode } from "react"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
  label: ReactNode
  value: ReactNode
  /** Bar length, 0-100. */
  percent: number
  /** Theme-token background class for the filled part, e.g. "bg-income". */
  barClass?: string
  /** Optional colour dot before the label (identity is still carried by the label text). */
  dotClass?: string
  hint?: ReactNode
}

/** One labelled horizontal bar: label and value on top, track below. */
export function ReportBarRow({ label, value, percent, barClass = "bg-primary", dotClass, hint }: Props) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          {dotClass && <span className={cn("size-2.5 shrink-0 rounded-full", dotClass)} aria-hidden />}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className={cn("h-full rounded-full", barClass)} style={{ width: `${width}%` }} />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
