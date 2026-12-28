"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { useSongDetail, useSongMutations } from "../hooks/use-songs"
import { NS } from "../songs.constants"
import type { SongDetail } from "../songs.types"
import { SongFormDialog } from "./song-form-dialog"

interface Props {
  songId: string
  onClose: () => void
}

/** Edits a song of which only the id is known, for example from the music library. */
export function SongEditDialog({ songId, onClose }: Props) {
  const { t } = useT(NS)
  const detail = useSongDetail(songId)
  const { update } = useSongMutations()
  // The song as it was when the form opened: loading it again must not replace what the user writes.
  const [song, setSong] = useState<SongDetail | null>(null)
  if (!song && detail.song && !detail.isFetching) setSong(detail.song)

  if (song) {
    return <SongFormDialog open onOpenChange={(open) => !open && onClose()} song={song} onSave={(input) => update(song.id, input)} />
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("form.editTitle")}</DialogTitle>
        </DialogHeader>
        {detail.isError ? <p className="py-8 text-center text-sm text-destructive">{t("detail.loadError")}</p> : <Loading />}
      </DialogContent>
    </Dialog>
  )
}
