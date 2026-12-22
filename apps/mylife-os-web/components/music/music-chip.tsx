import type { ComponentProps } from "react"
import { cn } from "@workspace/ui/lib/utils"

interface Props extends ComponentProps<"button"> {
  active?: boolean
}

/** Rounded filter / toggle chip used across the music pages. */
export function MusicChip({ active = false, className, children, ...props }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active
          ? "border-primary bg-primary text-primary-foreground [&_small]:text-primary-foreground/85"
          : "border-border bg-card text-card-foreground hover:bg-brand-soft [&_small]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
