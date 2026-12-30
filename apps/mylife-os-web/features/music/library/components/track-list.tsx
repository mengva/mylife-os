"use client"

import { Download, Pause, Pencil, Play, Star } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER, HIGHLIGHTED } from "@/components/common/highlight"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration, formatFileSize } from "@/lib/music/music-format"
import { trackDetail } from "@/lib/music/track-detail"
import { NS } from "../library.constants"
import type { LibraryTrack } from "../library.types"

interface Props {
  tracks: LibraryTrack[]
  currentId: string | null
  isPlaying: boolean
  onPlay: (track: LibraryTrack) => void
  /** Saves the audio file on the device. */
  onDownload: (track: LibraryTrack) => void
  /** Opens the editor of the song. */
  onEdit: (songId: string) => void
}

const ROW_GRID = "grid grid-cols-[36px_44px_1fr_auto_32px_32px] items-center gap-2 sm:gap-3 lg:grid-cols-[36px_44px_1fr_120px_64px_72px_28px_32px_32px]"

export function TrackList({ tracks, currentId, isPlaying, onPlay, onDownload, onEdit }: Props) {
  const { t } = useT(NS)

  return (
    <div role="table" aria-label={t("tracks.title")}>
      {/* sr-only goes on the text, not the cell: a cell out of the flow would shift the other headers. */}
      <div role="row" className={cn(ROW_GRID, "hidden px-2.5 pb-1.5 text-xs font-semibold text-muted-foreground lg:grid")}>
        <span role="columnheader"><span className="sr-only">{t("tracks.play")}</span></span>
        <span role="columnheader"><span className="sr-only">{t("tracks.cover")}</span></span>
        <span role="columnheader" className="min-w-0 truncate">{t("tracks.track")}</span>
        <span role="columnheader">{t("tracks.type")}</span>
        <span role="columnheader">{t("tracks.length")}</span>
        <span role="columnheader">{t("tracks.size")}</span>
        <span role="columnheader"><span className="sr-only">{t("tracks.primary")}</span></span>
        <span role="columnheader"><span className="sr-only">{t("tracks.download")}</span></span>
        <span role="columnheader"><span className="sr-only">{t("player.edit")}</span></span>
      </div>

      {tracks.map((track) => {
        const isCurrent = track.id === currentId
        return (
          <div
            key={track.id}
            role="row"
            className={cn(ROW_GRID, "rounded-xl px-2.5 py-2 transition-colors", isCurrent ? HIGHLIGHTED : HIGHLIGHT_ON_HOVER)}
          >
            <span role="cell">
              <button
                type="button"
                onClick={() => onPlay(track)}
                aria-label={t(isCurrent && isPlaying ? "tracks.pauseTrack" : "tracks.playTrack", { title: track.title })}
                className={cn(
                  "grid size-9 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary hover:bg-primary hover:text-primary-foreground",
                )}
              >
                {isCurrent && isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
            </span>
            <span role="cell">
              <MusicCover seed={track.song.id} title={track.song.title} />
            </span>
            <span role="cell" className="min-w-0">
              <b className="block truncate font-semibold">{track.title}</b>
              <small className="block truncate text-muted-foreground">
                {trackDetail(track)}
                {track.versionNumber != null && ` · v${track.versionNumber}`}
              </small>
            </span>
            <span role="cell" className="hidden lg:block">
              <AudioKindBadge kind={track.kind} />
            </span>
            <span role="cell" className="hidden text-sm tabular-nums text-muted-foreground lg:block">
              {formatDuration(track.durationSeconds)}
            </span>
            <span role="cell" className="hidden text-sm tabular-nums text-muted-foreground lg:block">
              {formatFileSize(track.sizeBytes)}
            </span>
            <span role="cell" className="text-health" title={track.isPrimary ? t("tracks.primary") : undefined}>
              {track.isPrimary && (
                <>
                  <Star className="size-4 fill-current" aria-hidden="true" />
                  <span className="sr-only">{t("tracks.primary")}</span>
                </>
              )}
            </span>
            <span role="cell">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDownload(track)}
                aria-label={t("tracks.downloadTrack", { title: track.title })}
                title={t("tracks.download")}
              >
                <Download className="size-4" />
              </Button>
            </span>
            <span role="cell">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(track.song.id)}
                aria-label={t("tracks.editTrack", { title: track.title })}
                title={t("player.edit")}
              >
                <Pencil className="size-4" />
              </Button>
            </span>
          </div>
        )
      })}
    </div>
  )
}
