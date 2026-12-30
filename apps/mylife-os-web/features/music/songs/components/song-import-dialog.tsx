"use client"

import { useRef, useState } from "react"
import { CircleAlert, FileUp, Save, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useSongImport } from "../hooks/use-song-import"
import { IMPORT_ACCEPT, IMPORT_MAX_FILE_MB, IMPORT_MAX_FILES, NS } from "../songs.constants"
import { SongDraftCard } from "./song-draft-card"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Read songs from Word / Excel files, review them, then save them all. */
export function SongImportDialog({ open, onOpenChange }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const songImport = useSongImport(locale)
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const busy = songImport.reading || songImport.saving
  const count = songImport.drafts.length

  const close = (next: boolean) => {
    if (busy) return
    if (!next) songImport.reset()
    onOpenChange(next)
  }

  const save = async () => {
    if (await songImport.save()) close(false)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("importDialog.title")}</DialogTitle>
          <DialogDescription>{t("importDialog.description")}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              if (!busy && e.dataTransfer.files.length) void songImport.addFiles(e.dataTransfer.files)
            }}
            className={cn(
              "w-full rounded-2xl border-2 border-dashed px-5 py-7 text-center text-muted-foreground transition-colors",
              "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
              over
                ? "border-primary bg-brand-soft text-foreground"
                : "border-border bg-muted hover:border-primary hover:bg-brand-soft hover:text-foreground",
            )}
          >
            <span className="mx-auto mb-2 grid size-12 place-items-center rounded-2xl bg-brand-soft text-primary">
              <FileUp className="size-6" />
            </span>
            <b className="block text-foreground [font-family:var(--ui-display)]">{t("importDialog.drop")}</b>
            <span className="text-sm">{t("importDialog.dropHint", { files: IMPORT_MAX_FILES, mb: IMPORT_MAX_FILE_MB })}</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={IMPORT_ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) void songImport.addFiles(e.target.files)
              e.target.value = ""
            }}
          />

          {count === 0 && !songImport.reading && (
            <details className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">{t("importDialog.formatTitle")}</summary>
              <p className="mt-2">{t("importDialog.formatWord")}</p>
              <p className="mt-2">{t("importDialog.formatExcel")}</p>
            </details>
          )}

          {songImport.fileErrors.length > 0 && (
            <ul role="alert" className="space-y-1 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {songImport.fileErrors.map((error, i) => (
                <li key={`${error.fileName}-${i}`} className="flex gap-2">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" />
                  {t(`importDialog.fileErrors.${error.reason}`, { file: error.fileName, mb: IMPORT_MAX_FILE_MB })}
                </li>
              ))}
            </ul>
          )}

          {songImport.reading && (
            <div className="text-center text-sm text-muted-foreground">
              <Loading />
              {t("importDialog.reading")}
            </div>
          )}

          {count > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p>
                  <b>{t("importDialog.ready", { count })}</b>
                  {songImport.invalidCount > 0 && (
                    <span className="text-destructive"> · {t("importDialog.invalid", { count: songImport.invalidCount })}</span>
                  )}
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={songImport.reset} disabled={busy}>
                  <Trash2 className="size-4" />
                  {t("importDialog.clear")}
                </Button>
              </div>
              {songImport.drafts.map((draft) => (
                <SongDraftCard
                  key={draft.key}
                  draft={draft}
                  errors={songImport.errors[draft.key]}
                  disabled={songImport.saving}
                  onChange={(patch) => songImport.updateDraft(draft.key, patch)}
                  onRemove={() => songImport.removeDraft(draft.key)}
                />
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => close(false)} disabled={busy}>
            {t("cancel")}
          </Button>
          <Button type="button" onClick={save} disabled={busy || count === 0 || songImport.invalidCount > 0}>
            <Save className="size-4" />
            {songImport.saving ? t("importDialog.saving") : t("importDialog.save", { count })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
