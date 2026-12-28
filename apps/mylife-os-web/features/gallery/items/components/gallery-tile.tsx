"use client"

import { Heart, ImageOff, Play, Video } from "lucide-react"
import { useExpiringLink } from "@/lib/media/use-expiring-link"
import { formatDuration } from "@/lib/music/music-format"
import type { GalleryItem } from "../items.types"
import { itemName } from "../items.utils"

interface Props {
  item: GalleryItem
  onOpen: () => void
  /** The link of the picture no longer works. */
  onExpired: () => void
}

/** One photo or video of the grid. */
export function GalleryTile({ item, onOpen, onExpired }: Props) {
  const thumbnail = useExpiringLink(item.thumbnailUrl, onExpired)
  const isVideo = item.kind === "VIDEO"
  const Icon = isVideo ? Video : ImageOff

  return (
    <button
      type="button"
      aria-label={itemName(item)}
      title={itemName(item)}
      onClick={onOpen}
      className="relative block aspect-square w-full overflow-hidden rounded-xl bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {thumbnail.url && !thumbnail.failed ? (
        // Already sized by our API, and private: next/image could not read it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail.url} alt="" loading="lazy" onError={thumbnail.onError} className="size-full object-cover" />
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-1 p-2 text-muted-foreground">
          <Icon className="size-7 shrink-0" aria-hidden="true" />
          <span className="w-full truncate text-[11px]">{itemName(item)}</span>
        </span>
      )}
      {isVideo && (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-popover/90 px-1.5 py-0.5 text-[11px] text-popover-foreground">
          <Play className="size-3" aria-hidden="true" />
          {item.durationSeconds !== null && formatDuration(item.durationSeconds)}
        </span>
      )}
      {item.isFavorite && (
        <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-popover/90 text-destructive">
          <Heart className="size-3.5 fill-current" aria-hidden="true" />
        </span>
      )}
    </button>
  )
}
