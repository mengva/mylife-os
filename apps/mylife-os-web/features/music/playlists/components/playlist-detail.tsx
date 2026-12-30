"use client"

import { useMemo } from "react"
import { ChevronDown, ChevronUp, Pause, Play, Trash2, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER, HIGHLIGHTED } from "@/components/common/highlight"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration } from "@/lib/music/music-format"
import { trackDetail } from "@/lib/music/track-detail"
import type { PlaylistMoveDirection } from "@workspace/shared/schema/music"
import { usePlayPlaylist } from "../hooks/use-play-playlist"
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
  const { currentId, isPlaying, toggle, playTrack } = usePlayPlaylist(playlist)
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
        {tracks.length > 0 && (
          <Button onClick={toggle}>
            {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            {t(isPlaying ? "pause" : "play")}
          </Button>
        )}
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
            const isCurrent = audioId === currentId
            return (
              <li
                key={audioId}
                aria-current={isCurrent || undefined}
                className={cn(
                  "grid grid-cols-[28px_40px_1fr_auto] items-center gap-3 rounded-xl px-2.5 py-2 transition-colors sm:grid-cols-[28px_40px_1fr_auto_auto_auto]",
                  isCurrent ? HIGHLIGHTED : HIGHLIGHT_ON_HOVER,
                )}
              >
                <span className="text-center tabular-nums text-muted-foreground">{index + 1}</span>
                {/* On the cover: a phone has no room for one more column. */}
                <span className="relative">
                  <MusicCover seed={song.id} title={song.title} size="sm" imageUrl={song.coverUrl}>
                    {/* No letter: it would show through behind the button. */}
                    {""}
                  </MusicCover>
                  <button
                    type="button"
                    onClick={() => playTrack(audioId)}
                    aria-label={t(isCurrent && isPlaying ? "pauseTrack" : "playTrack", { title: track.title })}
                    className="absolute inset-0 grid place-items-center rounded-xl bg-deep/55 text-primary-foreground transition-colors hover:bg-deep/75 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {isCurrent && isPlaying ? <Pause className="size-4.5" /> : <Play className="size-4.5" />}
                  </button>
                </span>
                <div className="min-w-0">
                  <b className="block truncate font-semibold">{track.title}</b>
                  <small className="block truncate text-muted-foreground">{trackDetail(track)}</small>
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
