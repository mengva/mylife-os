"use client"

import { useCallback } from "react"
import { cn } from "@workspace/ui/lib/utils"

const FRAME = "size-16 shrink-0 rounded-lg border border-border bg-muted object-cover"

/** A saved receipt as a small square. */
export function ReceiptThumbnail({ url, alt, className }: { url: string; alt: string; className?: string }) {
  // Already sized by our API, and private: next/image could not read it.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={cn(FRAME, className)} />
}

/** A chosen image that is not uploaded yet. */
export function ReceiptFileThumbnail({ file, alt }: { file: File; alt: string }) {
  // The local URL lives exactly as long as the <img> on the page.
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return
      const url = URL.createObjectURL(file)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file]
  )
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={show} alt={alt} className={FRAME} />
}
