"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { MusicLoadError } from "@/components/music/music-load-error"
import { usePlaylist, usePlaylistMutations, usePlaylists } from "../hooks/use-playlists"
import { NS } from "../playlists.constants"
import { PlaylistCreateForm } from "./playlist-create-form"
import { PlaylistDetail } from "./playlist-detail"
import { PlaylistList } from "./playlist-list"

/** The error toast is already shown by the mutation. */
const ignore = () => undefined

export default function PlaylistsPage() {
  const { t } = useT(NS)
  const [adding, setAdding] = useState(false)
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { playlists, isLoading, isError, refetch } = usePlaylists()
  // Nothing picked, or the picked one was deleted: the first playlist.
  const selectedId = (playlists.find((p) => p.id === pickedId) ?? playlists[0])?.id ?? null
  const detail = usePlaylist(selectedId)
  const { create, remove, addAudio, removeAudio, moveAudio, isChanging } = usePlaylistMutations()

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setAdding((v) => !v)} disabled={isLoading || isError}>
            <Plus className="size-4" />
            {t("new")}
          </Button>
        }
      />

      {isError ? (
        <MusicLoadError onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Loading />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
          <PlaylistList
            playlists={playlists}
            selectedId={selectedId}
            onSelect={setPickedId}
            form={
              adding && (
                <PlaylistCreateForm
                  onCancel={() => setAdding(false)}
                  onCreate={async (input) => {
                    const created = await create(input)
                    setPickedId(created.id)
                    setAdding(false)
                  }}
                />
              )
            }
          />

          {selectedId === null ? (
            <section className="rounded-2xl bg-card p-10 text-center text-muted-foreground">{t("pick")}</section>
          ) : detail.isError ? (
            <MusicLoadError onRetry={() => void detail.refetch()} />
          ) : !detail.playlist ? (
            <Loading />
          ) : (
            <PlaylistDetail
              key={selectedId}
              playlist={detail.playlist}
              busy={isChanging}
              onDelete={() => setConfirmDelete(true)}
              onAdd={(audioId) => addAudio({ playlistId: selectedId, audioId })}
              onRemove={(audioId) => void removeAudio({ playlistId: selectedId, audioId }).catch(ignore)}
              onMove={(audioId, direction) => void moveAudio({ playlistId: selectedId, audioId }, direction).catch(ignore)}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("confirmDelete.title")}
        description={t("confirmDelete.description", { name: detail.playlist?.name ?? "" })}
        confirmLabel={t("confirmDelete.confirm")}
        cancelLabel={t("confirmDelete.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!selectedId) return
          try {
            await remove(selectedId)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />
    </div>
  )
}
