"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, Plus, Trash2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { DEMO_AUDIOS, demoAudio, demoSong } from "@/lib/music/music-demo-data"
import { formatDuration } from "@/lib/music/music-format"
import { NS } from "../playlists.constants"
import type { DemoPlaylist } from "../playlists.types"
import { playlistDuration } from "../playlists.utils"
import { PlaylistCover } from "./playlist-cover"

interface Props {
  playlist: DemoPlaylist | null
  onDelete: () => void
  onAdd: (audioId: string) => boolean
  onRemove: (index: number) => void
  onMove: (index: number, direction: -1 | 1) => void
}

export function PlaylistDetail({ playlist, onDelete, onAdd, onRemove, onMove }: Props) {
  const { t } = useT(NS)
  const [toAdd, setToAdd] = useState("")

  if (!playlist) {
    return <section className="rounded-2xl bg-card p-10 text-center text-muted-foreground">{t("pick")}</section>
  }

  const available = DEMO_AUDIOS.filter((a) => !playlist.audioIds.includes(a.id))

  const add = () => {
    if (!toAdd) return
    if (onAdd(toAdd)) toast.success(t("toast.added"))
    else toast.error(t("toast.alreadyIn"))
    setToAdd("")
  }

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <PlaylistCover audioIds={playlist.audioIds} large />
        <div className="min-w-44 flex-1">
          <h2 className="text-xl font-bold [font-family:var(--ui-display)]">{playlist.name}</h2>
          <p className="text-muted-foreground">{playlist.description || t("noDescription")}</p>
          <p className="text-muted-foreground">
            {t("trackCount", { count: playlist.audioIds.length })} · {t("totalTime", { time: formatDuration(playlistDuration(playlist)) })}
          </p>
        </div>
        <Button
          variant="outline"
          className="text-destructive"
          onClick={() => {
            onDelete()
            toast.success(t("toast.deleted"))
          }}
        >
          <Trash2 className="size-4" />
          {t("delete")}
        </Button>
      </div>

      {playlist.audioIds.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="space-y-0.5">
          {playlist.audioIds.map((id, index) => {
            const audio = demoAudio(id)
            const song = audio ? demoSong(audio.songId) : undefined
            if (!audio || !song) return null
            return (
              <li
                key={id}
                className="grid grid-cols-[28px_40px_1fr_auto] items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-brand-soft sm:grid-cols-[28px_40px_1fr_auto_auto_auto]"
              >
                <span className="text-center tabular-nums text-muted-foreground">{index + 1}</span>
                <MusicCover seed={song.id} title={song.title} size="sm" />
                <div className="min-w-0">
                  <b className="block truncate font-semibold">{audio.title}</b>
                  <small className="block truncate text-muted-foreground">{song.title}</small>
                </div>
                <AudioKindBadge kind={audio.kind} className="hidden sm:inline-flex" />
                <span className="hidden text-sm tabular-nums text-muted-foreground sm:block">
                  {formatDuration(audio.durationSeconds)}
                </span>
                <span className="flex items-center gap-1">
                  <span className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => onMove(index, -1)}
                      disabled={index === 0}
                      aria-label={t("moveUp")}
                      className="grid h-4.5 place-items-center text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-30"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(index, 1)}
                      disabled={index === playlist.audioIds.length - 1}
                      aria-label={t("moveDown")}
                      className="grid h-4.5 place-items-center text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-30"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </span>
                  <Button variant="outline" size="icon" onClick={() => onRemove(index)} aria-label={t("remove")}>
                    <X className="size-4" />
                  </Button>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <NativeSelect
          value={toAdd}
          onChange={(e) => setToAdd(e.target.value)}
          aria-label={t("addPlaceholder")}
          className="min-w-44 flex-1 [&_select]:h-10 [&_select]:rounded-xl"
        >
          <NativeSelectOption value="">{t("addPlaceholder")}</NativeSelectOption>
          {available.map((a) => (
            <NativeSelectOption key={a.id} value={a.id}>
              {a.title} · {formatDuration(a.durationSeconds)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button onClick={add} disabled={!toAdd} className="h-10">
          <Plus className="size-4" />
          {t("add")}
        </Button>
      </div>
    </section>
  )
}
