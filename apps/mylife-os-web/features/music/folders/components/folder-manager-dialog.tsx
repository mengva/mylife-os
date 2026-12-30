"use client"

import { useState } from "react"
import { Folder, FolderPlus, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER } from "@/components/common/highlight"
import { Loading } from "@/components/common/loading"
import { MusicLoadError } from "@/components/music/music-load-error"
import { useFolderMutations, useFolders } from "../hooks/use-folders"
import { NS } from "../folders.constants"
import type { SongFolder } from "../folders.types"
import { FolderNameField } from "./folder-name-field"

/** Which name is being written: of a new folder, or of the one with this id. */
type Naming = { id: string | null } | null

/** Create, rename and delete folders. */
export function FolderManagerDialog({ onClose }: { onClose: () => void }) {
  const { t } = useT(NS)
  const { folders, isLoading, isError, refetch } = useFolders()
  const { create, rename, remove } = useFolderMutations()
  const [naming, setNaming] = useState<Naming>(null)
  const [deleting, setDeleting] = useState<SongFolder | null>(null)
  const stopNaming = () => setNaming(null)

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("hint")}</DialogDescription>
          </DialogHeader>

          {isError ? (
            <MusicLoadError onRetry={() => void refetch()} />
          ) : isLoading ? (
            <Loading />
          ) : (
            // Padding for the focus rings, which the scrolling would cut off.
            <div className="-m-1 min-h-0 space-y-3 overflow-y-auto p-1">
              {naming && naming.id === null ? (
                <FolderNameField onSave={(name) => create(name).then(stopNaming)} onCancel={stopNaming} />
              ) : (
                <Button variant="outline" onClick={() => setNaming({ id: null })}>
                  <FolderPlus className="size-4" />
                  {t("new")}
                </Button>
              )}

              {folders.length === 0 ? (
                <p className="text-muted-foreground">{t("noFolders")}</p>
              ) : (
                <ul className="space-y-1">
                  {folders.map((folder) => (
                    <li key={folder.id} className={cn("flex items-center gap-2 rounded-xl px-2 py-1.5", HIGHLIGHT_ON_HOVER)}>
                      {naming?.id === folder.id ? (
                        <FolderNameField
                          name={folder.name}
                          onSave={(name) => rename(folder.id, name).then(stopNaming)}
                          onCancel={stopNaming}
                        />
                      ) : (
                        <>
                          <Folder className="size-4.5 shrink-0 text-primary" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate font-medium">{folder.name}</span>
                          <small className="shrink-0 text-muted-foreground">{t("songCount", { count: folder.songCount })}</small>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setNaming({ id: folder.id })}
                            aria-label={t("rename", { name: folder.name })}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleting(folder)}
                            aria-label={t("delete", { name: folder.name })}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("confirmDelete.title")}
        description={t("confirmDelete.description", { name: deleting?.name ?? "" })}
        confirmLabel={t("confirmDelete.confirm")}
        cancelLabel={t("confirmDelete.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove(deleting.id)
            setDeleting(null)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />
    </>
  )
}
