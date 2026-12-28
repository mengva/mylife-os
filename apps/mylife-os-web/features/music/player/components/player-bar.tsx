"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Pause, Play, Repeat1, SkipBack, SkipForward, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { FavoriteButton } from "@/components/music/favorite-button"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration } from "@/lib/music/music-format"
import { useCurrentTrack } from "../hooks/use-current-track"
import { usePlayer } from "../hooks/use-player"
import { playerControls } from "../player.controls"
import { BAR_HEIGHT, LIBRARY_HREF, NS } from "../player.constants"
import { usePlayerStore } from "../player.store"
import type { PlayerTrack } from "../player.types"
import { trackSubtitle } from "../player.utils"

/** The one music player of the app. It stays while pages change, and shows nothing until something is played. */
export function PlayerBar() {
  usePlayer()
  const { track, song } = useCurrentTrack()
  return track && <Bar track={track} song={song} />
}

function Bar({ track, song }: { track: PlayerTrack; song: ReturnType<typeof useCurrentTrack>["song"] }) {
  const { t } = useT(NS)
  const isPlaying = usePlayerStore((state) => state.isPlaying)
  const hasError = usePlayerStore((state) => state.hasError)
  const repeatOne = usePlayerStore((state) => state.repeatOne)

  // What else is at the bottom of the screen makes room: messages, and pages as high as the screen.
  useEffect(() => {
    const { style } = document.documentElement
    style.setProperty("--player-height", BAR_HEIGHT)
    return () => void style.removeProperty("--player-height")
  }, [])

  return (
    <section
      aria-label={t("player.bar")}
      style={{ height: BAR_HEIGHT }}
      className="sticky bottom-0 z-30 flex flex-col justify-center gap-1 border-t border-border bg-card px-3 text-card-foreground sm:px-4 print:hidden!"
    >
      <Progress />
      <div className="flex items-center gap-2 sm:gap-3">
        <MusicCover seed={track.song.id} title={track.song.title} size="sm" imageUrl={song?.cover?.thumbnailUrl} />
        <div className="min-w-0 flex-1">
          <Link href={LIBRARY_HREF} className="block truncate font-semibold hover:underline">
            {track.title}
          </Link>
          {hasError ? (
            <small role="alert" className="block truncate text-destructive">
              {t("player.error")}
            </small>
          ) : (
            <small className="block truncate text-muted-foreground">{trackSubtitle(track)}</small>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon-lg" onClick={playerControls.previous} aria-label={t("player.previous")} className="max-sm:hidden">
            <SkipBack className="size-4.5" />
          </Button>
          <Button
            size="icon-lg"
            onClick={playerControls.toggle}
            aria-label={isPlaying ? t("player.pause") : t("player.play")}
            className="size-10 rounded-full"
          >
            {isPlaying ? <Pause className="size-4.5" /> : <Play className="size-4.5" />}
          </Button>
          <Button variant="ghost" size="icon-lg" onClick={playerControls.next} aria-label={t("player.next")}>
            <SkipForward className="size-4.5" />
          </Button>
          {/* A phone has no room for it here: there it is in the card of the library. */}
          <Button
            variant="ghost"
            size="icon-lg"
            onClick={playerControls.toggleRepeatOne}
            aria-pressed={repeatOne}
            aria-label={t("player.repeatOne")}
            title={t("player.repeatOne")}
            className={cn("max-sm:hidden", repeatOne && "bg-brand-soft text-primary hover:bg-brand-soft hover:text-primary")}
          >
            <Repeat1 className="size-4.5" />
          </Button>
        </div>
        {song && <FavoriteButton songId={song.id} title={song.title} isFavorite={song.isFavorite} />}
        <Button variant="ghost" size="icon-lg" onClick={playerControls.stop} aria-label={t("player.close")}>
          <X className="size-4.5" />
        </Button>
      </div>
    </section>
  )
}

/** On its own: the position changes several times a second. */
function Progress() {
  const { t } = useT(NS)
  const position = usePlayerStore((state) => Math.floor(state.position))
  const duration = usePlayerStore((state) => state.duration)

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
      <span>{formatDuration(position)}</span>
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.floor(duration))}
        step={1}
        value={position}
        onChange={(e) => playerControls.seek(Number(e.target.value))}
        aria-label={t("player.seek")}
        aria-valuetext={`${formatDuration(position)} / ${formatDuration(duration)}`}
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-primary"
      />
      <span>{formatDuration(duration)}</span>
    </div>
  )
}
