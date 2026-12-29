"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Download, Heart, ImageOff, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"
import { formatDateTime } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useExpiringLink } from "@/lib/media/use-expiring-link"
import { NS } from "../items.constants"
import type { GalleryItem, GalleryItemChanges } from "../items.types"
import { itemName } from "../items.utils"
import { GalleryDetailsForm } from "./gallery-details-form"

interface Props {
  items: GalleryItem[]
  openId: string | null
  /** Another item, or null to close. */
  onOpen: (id: string | null) => void
  /** The last loaded item is close. */
  onNearEnd: () => void
  onExpired: () => void
  onSave: (item: GalleryItem, changes: GalleryItemChanges) => Promise<unknown>
  onDownload: (item: GalleryItem) => void
  onDelete: (item: GalleryItem) => void
  isSaving: boolean
}

/** One photo or video, large, with the ones before and after it. */
export function GalleryViewer({ items, openId, onOpen, onNearEnd, onExpired, ...actions }: Props) {
  const { t } = useT(NS)
  // An item that left the list (deleted, or no longer a favourite) closes the window.
  const index = items.findIndex(({ id }) => id === openId)
  const item = items[index]
  const previous = item && items[index - 1]
  const next = item && items[index + 1]

  const isNearEnd = item !== undefined && index >= items.length - 2
  useEffect(() => {
    if (isNearEnd) onNearEnd()
    // Asked once for each new end of the list, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNearEnd, items.length])

  // On the window: a button that was just switched off (the last photo) gives the focus to nobody.
  const previousId = previous?.id
  const nextId = next?.id
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // A text field and a video use these keys themselves.
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, video")) return
      const target = event.key === "ArrowLeft" ? previousId : event.key === "ArrowRight" ? nextId : undefined
      if (target) onOpen(target)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [previousId, nextId, onOpen])

  return (
    <Dialog open={item !== undefined} onOpenChange={(open) => !open && onOpen(null)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        {item && (
          <>
            <DialogTitle className="pr-8 wrap-anywhere">{itemName(item)}</DialogTitle>
            <div className="relative">
              <ViewerMedia key={item.id} item={item} onExpired={onExpired} />
              <StepButton side="left" label={t("previous")} onClick={previous && (() => onOpen(previous.id))} />
              <StepButton side="right" label={t("next")} onClick={next && (() => onOpen(next.id))} />
            </div>
            <ViewerDetails key={`details-${item.id}`} item={item} {...actions} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function StepButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: (() => void) | undefined }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight
  return (
    // Placed by a box around it: a pressed button moves by itself, which would undo its own place.
    <div className={cn("absolute top-1/2 -translate-y-1/2", side === "left" ? "left-2" : "right-2")}>
      <Button type="button" size="icon" variant="secondary" aria-label={label} disabled={!onClick} onClick={onClick} className="rounded-full shadow-sm">
        <Icon className="size-5" />
      </Button>
    </div>
  )
}

function ViewerMedia({ item, onExpired }: { item: GalleryItem; onExpired: () => void }) {
  const { t } = useT(NS)
  const { url, failed, onError } = useExpiringLink(item.url, onExpired)
  const frame = "h-[55dvh] w-full rounded-xl bg-muted object-contain"

  if (failed || !url) {
    return (
      <div className={cn(frame, "flex flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground")}>
        <ImageOff className="size-8" aria-hidden="true" />
        <p>{t("fileUnavailable")}</p>
      </div>
    )
  }
  if (item.kind === "VIDEO") {
    return <video src={url} controls playsInline preload="metadata" aria-label={itemName(item)} onError={onError} className={frame} />
  }
  // Already sized by our API, and private: next/image could not read it.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={itemName(item)} onError={onError} className={frame} />
}

type DetailsProps = Pick<Props, "onSave" | "onDownload" | "onDelete" | "isSaving"> & { item: GalleryItem }

function ViewerDetails({ item, onSave, onDownload, onDelete, isSaving }: DetailsProps) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [isEditing, setIsEditing] = useState(false)

  if (isEditing) {
    return (
      <GalleryDetailsForm
        item={item}
        isSaving={isSaving}
        onCancel={() => setIsEditing(false)}
        onSave={async (changes) => {
          await onSave(item, changes)
          setIsEditing(false)
        }}
      />
    )
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <DialogDescription>{formatDateTime(item.takenAt, locale)}</DialogDescription>
      <div className="flex gap-1.5">
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label={t("favorite")}
          aria-pressed={item.isFavorite}
          disabled={isSaving}
          // The error toast is already shown.
          onClick={() => void onSave(item, { isFavorite: !item.isFavorite }).catch(() => undefined)}
        >
          <Heart className={cn("size-4", item.isFavorite && "fill-current text-destructive")} />
        </Button>
        <Button type="button" size="icon" variant="outline" aria-label={t("download")} title={t("download")} onClick={() => onDownload(item)}>
          <Download className="size-4" />
        </Button>
        <Button type="button" size="icon" variant="outline" aria-label={t("edit")} onClick={() => setIsEditing(true)}>
          <Pencil className="size-4" />
        </Button>
        <Button type="button" size="icon" variant="outline" aria-label={t("delete")} onClick={() => onDelete(item)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </div>
    </div>
  )
}
