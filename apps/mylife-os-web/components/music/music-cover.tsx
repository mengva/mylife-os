import type { CSSProperties, ReactNode } from "react"
import { cn } from "@workspace/ui/lib/utils"
import { titleInitial } from "@/lib/music/music-format"

/**
 * Cover gradients built only from palette tokens, so covers follow the active
 * palette and light/dark mode.
 */
const COVER_GRADIENTS = [
  "linear-gradient(135deg, var(--p-brand), var(--p-deep))",
  "linear-gradient(135deg, var(--p-sun), var(--p-expense))",
  "linear-gradient(135deg, var(--p-needs), var(--p-deep))",
  "linear-gradient(135deg, var(--p-expense), var(--p-w1))",
  "linear-gradient(135deg, var(--p-w2), var(--p-needs))",
] as const

/** Stable gradient for a song id (same song -> same cover everywhere). */
export function musicCoverBackground(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return COVER_GRADIENTS[Math.abs(hash) % COVER_GRADIENTS.length]!
}

const SIZE_CLASS = {
  sm: "size-10 rounded-xl text-base",
  md: "size-11 rounded-xl text-lg",
  lg: "size-14 rounded-2xl text-2xl",
  xl: "size-24 rounded-2xl text-4xl sm:size-32 sm:text-5xl",
} as const

interface Props {
  /** Usually the song id. */
  seed: string
  /** Title used for the initial letter. */
  title: string
  size?: keyof typeof SIZE_CLASS
  /** Replaces the initial letter (for example an icon). */
  children?: ReactNode
  /** An uploaded cover image; the gradient stays behind it while it loads. */
  imageUrl?: string | null
  className?: string
}

export function MusicCover({ seed, title, size = "md", children, imageUrl, className }: Props) {
  const style: CSSProperties = { background: musicCoverBackground(seed) }
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "grid shrink-0 place-items-center font-bold text-primary-foreground shadow-sm [font-family:var(--ui-display)]",
        SIZE_CLASS[size],
        imageUrl && "overflow-hidden",
        className,
      )}
    >
      {imageUrl ? (
        // Already sized and compressed by the image storage; next/image would add nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        (children ?? titleInitial(title))
      )}
    </div>
  )
}
