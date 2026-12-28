"use client"

import { RotateCcw, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"
import { NS } from "../items.constants"
import type { GalleryUpload } from "../items.types"

interface Props {
  uploads: GalleryUpload[]
  onRetry: (upload: GalleryUpload) => void
  onRemove: (upload: GalleryUpload) => void
}

/** The files on their way to the gallery. */
export function GalleryUploads({ uploads, onRetry, onRemove }: Props) {
  const { t } = useT(NS)
  return (
    <ul aria-label={t("uploads")} className="max-h-72 divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-card">
      {uploads.map((upload) => {
        const { key, file, status, progress, error } = upload
        return (
          <li key={key} className="flex items-center gap-2 p-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{file.name}</span>
                {status !== "failed" && (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {status === "waiting" ? t("waiting") : `${progress}%`}
                  </span>
                )}
              </div>
              {status === "failed" ? (
                <p role="alert" className="text-xs wrap-anywhere text-destructive">
                  {error}
                </p>
              ) : (
                <Progress value={progress} aria-label={file.name} />
              )}
            </div>
            {status === "failed" && (
              <Button type="button" size="icon" variant="ghost" aria-label={t("retryFile", { name: file.name })} onClick={() => onRetry(upload)}>
                <RotateCcw className="size-4" />
              </Button>
            )}
            <Button type="button" size="icon" variant="ghost" aria-label={t("removeFile", { name: file.name })} onClick={() => onRemove(upload)}>
              <X className="size-4" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
