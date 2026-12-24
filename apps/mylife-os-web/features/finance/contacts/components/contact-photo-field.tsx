"use client"

import { useRef } from "react"
import { ImagePlus, Trash2, Undo2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { MEDIA_IMAGE_MAX_MB, MEDIA_IMAGE_MIME_TYPES, MEDIA_IMAGE_TYPES_LABEL } from "@workspace/shared/schema/media"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { imageFileError, useReleaseObjectUrl } from "@/lib/media/use-image-upload"
import { NS } from "../contacts.constants"
import type { PhotoChange } from "../contacts.types"
import { ContactAvatar } from "./contact-avatar"

interface Props {
  name: string
  /** The saved photo, if any. */
  savedUrl: string | null
  change: PhotoChange
  onChange: (change: PhotoChange) => void
  error: string | null
  onError: (error: string | null) => void
  disabled?: boolean
}

/** Photo picker: choose, replace or remove; the change is applied when the contact is saved. */
export function ContactPhotoField({ name, savedUrl, change, onChange, error, onError, disabled }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const input = useRef<HTMLInputElement>(null)
  useReleaseObjectUrl(change.kind === "file" ? change.previewUrl : null)
  const shownUrl = change.kind === "file" ? change.previewUrl : change.kind === "remove" ? null : savedUrl

  const choose = (file: File | undefined) => {
    if (!file) return
    const message = imageFileError("CONTACT_AVATAR", file, locale)
    onError(message)
    if (!message) onChange({ kind: "file", file, previewUrl: URL.createObjectURL(file) })
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{t("form.photo")}</p>
      <div className="flex items-center gap-4">
        <ContactAvatar name={name || "?"} imageUrl={shownUrl} size="lg" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <input
            ref={input}
            type="file"
            accept={MEDIA_IMAGE_MIME_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-label={t("form.photoChoose")}
            onChange={(event) => {
              choose(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={disabled}>
              <ImagePlus className="size-4" />
              {shownUrl ? t("form.photoReplace") : t("form.photoChoose")}
            </Button>
            {change.kind !== "keep" && (
              <Button type="button" variant="ghost" size="sm" onClick={() => { onChange({ kind: "keep" }); onError(null) }} disabled={disabled}>
                <Undo2 className="size-4" />
                {t("form.photoUndo")}
              </Button>
            )}
            {shownUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => { onChange(savedUrl ? { kind: "remove" } : { kind: "keep" }); onError(null) }}
                disabled={disabled}
              >
                <Trash2 className="size-4" />
                {t("form.photoRemove")}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {t("form.photoHint", { types: MEDIA_IMAGE_TYPES_LABEL, max: MEDIA_IMAGE_MAX_MB })}
          </p>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  )
}
