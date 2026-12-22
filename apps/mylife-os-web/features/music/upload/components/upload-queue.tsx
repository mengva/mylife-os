"use client"

import { Check, FileAudio, ListChecks, Upload, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { formatFileSize } from "@/lib/music/music-format"
import { MAX_UPLOAD_MB, NS } from "../upload.constants"
import type { UploadQueueItem } from "../upload.types"

interface Props {
  queue: UploadQueueItem[]
  running: boolean
  waitingCount: number
  hasFinished: boolean
  onRemove: (id: number) => void
  onClearFinished: () => void
  onStart: () => void
}

export function UploadQueue({ queue, running, waitingCount, hasFinished, onRemove, onClearFinished, onStart }: Props) {
  const { t } = useT(NS)

  const statusText = (item: UploadQueueItem) => {
    if (item.error === "tooLarge") return t("queue.tooLarge", { max: MAX_UPLOAD_MB })
    if (item.error === "notAudio") return t("queue.notAudio")
    return t(`queue.${item.state}`)
  }

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <ListChecks className="size-4.5" />
        {t("queue.title")}
        <small className="ml-auto font-normal text-muted-foreground [font-family:var(--ui-font)]">{queue.length}</small>
      </h2>

      {queue.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t("queue.empty")}</p>
      ) : (
        <ul aria-live="polite">
          {queue.map((item) => (
            <li key={item.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 border-b border-border py-2.5 last:border-0">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-primary">
                {item.state === "done" ? <Check className="size-5" /> : <FileAudio className="size-5" />}
              </span>
              <div className="min-w-0">
                <b className="block truncate font-semibold">{item.name}</b>
                <small className="text-muted-foreground">
                  {formatFileSize(item.size)} ·{" "}
                  <span
                    className={cn(
                      item.error && "font-semibold text-destructive",
                      item.state === "done" && "font-semibold text-primary",
                    )}
                  >
                    {statusText(item)}
                  </span>
                </small>
                {!item.error && (
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-border"
                    role="progressbar"
                    aria-label={item.name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(item.progress)}
                  >
                    <i className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${item.progress}%` }} />
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => onRemove(item.id)}
                disabled={item.state === "uploading"}
                aria-label={t("queue.remove", { name: item.name })}
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3.5 flex flex-wrap justify-end gap-2.5">
        <Button variant="outline" onClick={onClearFinished} disabled={!hasFinished}>
          {t("queue.clear")}
        </Button>
        <Button onClick={onStart} disabled={running || waitingCount === 0}>
          <Upload className="size-4" />
          {t("queue.start")}
        </Button>
      </div>
    </section>
  )
}
