"use client"

import { AlertCircle, RotateCw, Video, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"
import { NS } from "../conversations.constants"
import type { DraftAttachment } from "../conversations.types"

interface Props {
  drafts: DraftAttachment[]
  onRemove: (draft: DraftAttachment) => void
  onRetry: (draft: DraftAttachment) => void
}

/** The files of the message being written, with the progress of each upload. */
export function AttachmentTray({ drafts, onRemove, onRetry }: Props) {
  const { t } = useT(NS)
  if (drafts.length === 0) return null

  return (
    <ul aria-label={t("attachedFiles")} className="mb-2 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
      {drafts.map((draft) => (
        <li key={draft.key} className="flex w-full items-center gap-2 rounded-xl border border-border bg-background p-1.5 sm:w-60">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
            {draft.previewUrl ? (
              // A local file, or a private image our API already sized.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.previewUrl} alt="" className="size-full object-cover" />
            ) : (
              <Video className="size-5" />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-xs font-medium">{draft.fileName}</p>
            {draft.status === "uploading" && <Progress value={draft.progress} aria-label={t("uploading", { name: draft.fileName })} />}
            {draft.status === "failed" && (
              <p role="alert" className="flex items-center gap-1 text-[11px] text-destructive">
                <AlertCircle className="size-3 shrink-0" />
                <span className="line-clamp-2">{draft.error}</span>
              </p>
            )}
          </div>
          {draft.status === "failed" && (
            <Button type="button" size="icon-sm" variant="ghost" onClick={() => onRetry(draft)} title={t("retry")}>
              <RotateCw className="size-3.5" />
              <span className="sr-only">{t("retry")}</span>
            </Button>
          )}
          <Button type="button" size="icon-sm" variant="ghost" onClick={() => onRemove(draft)} title={t("removeFile", { name: draft.fileName })}>
            <X className="size-3.5" />
            <span className="sr-only">{t("removeFile", { name: draft.fileName })}</span>
          </Button>
        </li>
      ))}
    </ul>
  )
}
