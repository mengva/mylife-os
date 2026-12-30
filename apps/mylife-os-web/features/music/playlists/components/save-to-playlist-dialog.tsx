"use client"

import { useState } from "react"
import { ListMusic, Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER } from "@/components/common/highlight"
import { Loading } from "@/components/common/loading"
import { MusicLoadError } from "@/components/music/music-load-error"
import { formatDuration } from "@/lib/music/music-format"
import { usePlaylistMutations, usePlaylists, useSongAudios } from "../hooks/use-playlists"
import { NS } from "../playlists.constants"
import { PlaylistCreateForm } from "./playlist-create-form"

interface Props {
  song: { id: string; title: string }
  onClose: () => void
}

/** Adds the audio of a song to a playlist: one of the caller's, or a new one. */
export function SaveToPlaylistDialog({ song, onClose }: Props) {
  const { t } = useT(NS)
  const audio = useSongAudios(song.id)
  const lists = usePlaylists()
  const { create, addAudio, isChanging } = usePlaylistMutations()
  const [pickedAudioId, setPickedAudioId] = useState("")
  const [creating, setCreating] = useState(false)

  const { audios } = audio
  // Until one is picked: the main audio of the song, or else its newest.
  const audioId = (audios.find((a) => a.id === pickedAudioId) ?? audios.find((a) => a.isPrimary) ?? audios[0])?.id

  const save = async (playlistId: string) => {
    if (!audioId) return
    // A refusal is already shown as a toast, and another playlist can be picked.
    await addAudio({ playlistId, audioId }).then(onClose, () => undefined)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("saveSong.title")}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{song.title}</DialogDescription>
        </DialogHeader>

        {audio.isError || lists.isError ? (
          <MusicLoadError
            onRetry={() => {
              void audio.refetch()
              void lists.refetch()
            }}
          />
        ) : audio.isLoading || lists.isLoading ? (
          <Loading />
        ) : !audioId ? (
          <p className="py-6 text-center text-muted-foreground">{t("saveSong.noAudio")}</p>
        ) : (
          <div className="min-h-0 space-y-3 overflow-y-auto">
            {audios.length > 1 && (
              <label className="block">
                <span className="mb-1.5 block font-medium">{t("saveSong.audio")}</span>
                <NativeSelect
                  value={audioId}
                  onChange={(e) => setPickedAudioId(e.target.value)}
                  className="w-full [&_select]:h-10 [&_select]:rounded-xl"
                >
                  {audios.map((a) => (
                    <NativeSelectOption key={a.id} value={a.id}>
                      {/* All of one song: those without a title are told apart by their file. */}
                      {a.title === a.song.title ? a.fileName : a.title} · {formatDuration(a.durationSeconds)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
            )}

            {lists.playlists.length === 0 ? (
              !creating && <p className="text-muted-foreground">{t("none")}</p>
            ) : (
              <ul className="space-y-1">
                {lists.playlists.map((playlist) => (
                  <li key={playlist.id}>
                    <button
                      type="button"
                      disabled={isChanging}
                      onClick={() => void save(playlist.id)}
                      className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset disabled:opacity-50", HIGHLIGHT_ON_HOVER)}
                    >
                      <ListMusic className="size-4.5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate font-medium">{playlist.name}</span>
                      <small className="shrink-0 text-muted-foreground">{t("trackCount", { count: playlist.trackCount })}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {creating ? (
              <PlaylistCreateForm
                onCancel={() => setCreating(false)}
                onCreate={async (input) => {
                  const created = await create(input)
                  setCreating(false)
                  await save(created.id)
                }}
              />
            ) : (
              <Button variant="outline" onClick={() => setCreating(true)} disabled={isChanging}>
                <Plus className="size-4" />
                {t("new")}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
