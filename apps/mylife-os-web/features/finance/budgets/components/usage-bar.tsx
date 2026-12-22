import { cn } from "@workspace/ui/lib/utils"

interface Props {
  percent: number
  /** Token class for the filled part, e.g. "bg-needs". */
  barClass?: string
  className?: string
}

/** Horizontal usage bar. Turns to the expense color when over 100%. */
export function UsageBar({ percent, barClass = "bg-primary", className }: Props) {
  const over = percent > 100
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(percent, 100)}
      className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", over ? "bg-expense" : barClass)}
        style={{ width: `${Math.max(0, Math.min(percent, 100))}%` }}
      />
    </div>
  )
}
