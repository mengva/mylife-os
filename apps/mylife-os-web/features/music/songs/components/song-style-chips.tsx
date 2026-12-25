import { cn } from "@workspace/ui/lib/utils"

interface Props {
  styles: string[]
  /** Shows at most this many, then "+N". */
  max?: number
  /** Shows long styles in full on several lines instead of cutting them off. */
  wrap?: boolean
  className?: string
}

/** A song's styles as small tags. */
export function SongStyleChips({ styles, max, wrap = false, className }: Props) {
  if (styles.length === 0) return null
  const shown = max === undefined ? styles : styles.slice(0, max)
  const hidden = styles.length - shown.length
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((style) => (
        <li
          key={style}
          className={cn(
            "max-w-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground",
            wrap ? "rounded-xl wrap-anywhere whitespace-pre-line" : "truncate rounded-full",
          )}
        >
          {style}
        </li>
      ))}
      {hidden > 0 && <li className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">+{hidden}</li>}
    </ul>
  )
}
