"use client"

import { useRef, useState } from "react"
import { Camera, ImagePlus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { TRANSACTION_MAX_ATTACHMENTS } from "@workspace/shared/schema/finance"
import { MEDIA_IMAGE_MIME_TYPES, MEDIA_IMAGE_TYPES_LABEL, MEDIA_RECEIPT_MAX_MB } from "@workspace/shared/schema/media"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { imageFileError } from "@/lib/media/use-image-upload"
import { NS } from "../transactions.constants"
import { pickReceipts } from "../transactions.utils"

interface Props {
  /** How many more receipts the transaction can take. */
  room: number
  onPick: (files: File[]) => void
  disabled?: boolean
}

/** Buttons to choose images, or take a photo on a touch device, with the rules and the first problem below. */
export function ReceiptPicker({ room, onPick, disabled }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const library = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const isFull = room <= 0

  const choose = (list: FileList | null) => {
    const { files, issue } = pickReceipts(
      [...(list ?? [])],
      room,
      (file) => imageFileError("TRANSACTION_RECEIPT", file, locale),
      t("receipts.limit", { max: TRANSACTION_MAX_ATTACHMENTS })
    )
    setError(issue)
    if (files.length > 0) onPick(files)
  }

  const inputProps = {
    type: "file",
    accept: MEDIA_IMAGE_MIME_TYPES.join(","),
    className: "sr-only",
    tabIndex: -1,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      choose(event.target.files)
      event.target.value = "" // the same file can be chosen again
    },
  }

  return (
    <div className="space-y-2">
      <input ref={library} multiple aria-label={t("receipts.choose")} {...inputProps} />
      <input ref={camera} capture="environment" aria-label={t("receipts.camera")} {...inputProps} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => library.current?.click()} disabled={disabled || isFull}>
          <ImagePlus className="size-4" />
          {t("receipts.choose")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="hidden pointer-coarse:inline-flex"
          onClick={() => camera.current?.click()}
          disabled={disabled || isFull}
        >
          <Camera className="size-4" />
          {t("receipts.camera")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {isFull
          ? t("receipts.limit", { max: TRANSACTION_MAX_ATTACHMENTS })
          : t("receipts.hint", { types: MEDIA_IMAGE_TYPES_LABEL, size: MEDIA_RECEIPT_MAX_MB, max: TRANSACTION_MAX_ATTACHMENTS })}
      </p>
      {error && !isFull && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
