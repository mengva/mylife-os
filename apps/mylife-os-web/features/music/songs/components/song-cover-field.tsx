"use client"

import { useRef } from "react"
import { ImagePlus, Trash2, Undo2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { MEDIA_IMAGE_MAX_MB, MEDIA_IMAGE_MIME_TYPES, MEDIA_IMAGE_TYPES_LABEL } from "@workspace/shared/schema/media"
import { MusicCover } from "@/components/music/music-cover"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { imageFileError, useReleaseObjectUrl } from "@/lib/media/use-image-upload"
import type { CoverChange } from "../hooks/use-song-cover"
import { NS } from "../songs.constants"

interface Props {
  /** For the placeholder gradient (the song id, or "new"). */
  seed: string
  title: string
  /** The saved cover, if any. */
  savedUrl: string | null
  change: CoverChange
  onChange: (change: CoverChange) => void
  error: string | null
  onError: (error: string | null) => void
  disabled?: boolean
}

/** Cover picker: choose, replace or remove; the change is applied when the song is saved. */
export function SongCoverField({ seed, title, savedUrl, change, onChange, error, onError, disabled }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const input = useRef<HTMLInputElement>(null)
  useReleaseObjectUrl(change.kind === "file" ? change.previewUrl : null)
  const shownUrl = change.kind === "file" ? change.previewUrl : change.kind === "remove" ? null : savedUrl

  const choose = (file: File | undefined) => {
    if (!file) return
    const message = imageFileError("SONG_COVER", file, locale)
    onError(message)
    if (!message) onChange({ kind: "file", file, previewUrl: URL.createObjectURL(file) })
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{t("form.cover")}</p>
      <div className="flex items-center gap-4">
        <MusicCover seed={seed} title={title || "?"} size="xl" imageUrl={shownUrl} />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <input
            ref={input}
            type="file"
            accept={MEDIA_IMAGE_MIME_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-label={t("form.coverChoose")}
            onChange={(event) => {
              choose(event.target.files?.[0])
              event.target.value = ""
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()} disabled={disabled}>
              <ImagePlus className="size-4" />
              {shownUrl ? t("form.coverReplace") : t("form.coverChoose")}
            </Button>
            {change.kind !== "keep" && (
              <Button type="button" variant="ghost" size="sm" onClick={() => { onChange({ kind: "keep" }); onError(null) }} disabled={disabled}>
                <Undo2 className="size-4" />
                {t("form.coverUndo")}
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
                {t("form.coverRemove")}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {t("form.coverHint", { types: MEDIA_IMAGE_TYPES_LABEL, max: MEDIA_IMAGE_MAX_MB })}
          </p>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  )
}
