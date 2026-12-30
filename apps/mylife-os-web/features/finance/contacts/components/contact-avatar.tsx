"use client"

import { cn } from "@workspace/ui/lib/utils"
import { useNewestLink } from "@/lib/media/use-expiring-link"

const SIZE_CLASS = {
  sm: "size-6 rounded-full text-xs",
  md: "size-12 rounded-xl text-lg",
  lg: "size-20 rounded-2xl text-2xl",
} as const

/** Lao vowels written before their consonant (ເ ແ ໂ ໃ ໄ): the initial is the consonant after them. */
const isLeadingLaoVowel = (char: string) => {
  const code = char.charCodeAt(0)
  return code >= 0x0ec0 && code <= 0x0ec4
}

const initialOf = (name: string) => {
  const chars = Array.from(name.trim())
  return (chars.find((char) => !isLeadingLaoVowel(char)) ?? chars[0] ?? "?").toUpperCase()
}

interface Props {
  name: string
  imageUrl: string | null
  size?: keyof typeof SIZE_CLASS
  className?: string
  /** The link of the photo no longer works. */
  onExpired?: () => void
}

/** The contact's photo, or the first letter of the name. */
export function ContactAvatar({ name, imageUrl, size = "md", className, onExpired }: Props) {
  const { url, onError } = useNewestLink(imageUrl, onExpired)
  const base = cn("shrink-0 overflow-hidden", SIZE_CLASS[size], className)
  if (url) {
    // Already sized and compressed by storage; next/image would only add another copy.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" loading="lazy" onError={onError} className={cn(base, "bg-muted object-cover")} />
  }
  return (
    <div aria-hidden className={cn(base, "grid place-items-center bg-primary/10 font-bold text-primary")}>
      {initialOf(name)}
    </div>
  )
}
