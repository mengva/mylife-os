"use client"

import { useMemo } from "react"
import { ChevronDown, ChevronUp, Trash2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration } from "@/lib/music/music-format"
import type { PlaylistMoveDirection } from "@workspace/shared/schema/music"
import { NS } from "../playlists.constants"
import type { PlaylistDetail as Playlist } from "../playlists.types"
import { PlaylistAddAudio } from "./playlist-add-audio"
import { PlaylistCover } from "./playlist-cover"

interface Props {
  playlist: Playlist
  /** A change is being saved. */
  busy: boolean
  onDelete: () => void
  onAdd: (audioId: string) => Promise<void>
  onRemove: (audioId: string) => void
  onMove: (audioId: string, direction: PlaylistMoveDirection) => void
}

export function PlaylistDetail({ playlist, busy, onDelete, onAdd, onRemove, onMove }: Props) {
  const { t } = useT(NS)
  const { tracks } = playlist
  const usedAudioIds = useMemo(() => new Set(tracks.map((track) => track.audioId)), [tracks])

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <PlaylistCover songs={playlist.coverSongs} large />
        <div className="min-w-44 flex-1">
          <h2 className="text-xl font-bold [font-family:var(--ui-display)]">{playlist.name}</h2>
          <p className="text-muted-foreground">{playlist.description || t("noDescription")}</p>
          <p className="text-muted-foreground">
            {t("trackCount", { count: playlist.trackCount })} · {t("totalTime", { time: formatDuration(playlist.totalDurationSeconds) })}
          </p>
        </div>
        <Button
          variant="outline"
          className="text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
          {t("delete")}
        </Button>
      </div>

      {tracks.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="space-y-0.5">
          {tracks.map((track, index) => {
            const { audioId, song } = track
            return (
              <li
                key={audioId}
                className="grid grid-cols-[28px_40px_1fr_auto] items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-brand-soft sm:grid-cols-[28px_40px_1fr_auto_auto_auto]"
              >
                <span className="text-center tabular-nums text-muted-foreground">{index + 1}</span>
                <MusicCover seed={song.id} title={song.title} size="sm" imageUrl={song.coverUrl} />
                <div className="min-w-0">
                  <b className="block truncate font-semibold">{track.title}</b>
                  <small className="block truncate text-muted-foreground">{song.title}</small>
                </div>
                <AudioKindBadge kind={track.kind} className="hidden sm:inline-flex" />
                <span className="hidden text-sm tabular-nums text-muted-foreground sm:block">
                  {formatDuration(track.durationSeconds)}
                </span>
                <span className="flex items-center gap-1">
                  <span className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => onMove(audioId, "UP")}
                      disabled={busy || index === 0}
                      aria-label={t("moveUp")}
                      className="grid h-4.5 place-items-center text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-30"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(audioId, "DOWN")}
                      disabled={busy || index === tracks.length - 1}
                      aria-label={t("moveDown")}
                      className="grid h-4.5 place-items-center text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-30"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </span>
                  <Button variant="outline" size="icon" onClick={() => onRemove(audioId)} disabled={busy} aria-label={t("remove")}>
                    <X className="size-4" />
                  </Button>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      <PlaylistAddAudio usedAudioIds={usedAudioIds} disabled={busy} onAdd={onAdd} />
    </section>
  )
}
