"use client"

import { Disc3, Pause, Play, SkipBack, SkipForward } from "lucide-react"
import { useT } from "next-i18next/client"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration } from "@/lib/music/music-format"
import { playerControls, usePlayerStore } from "@/features/music/player"
import { COMMON_NS, NS } from "../library.constants"

export function NowPlayingCard() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const track = usePlayerStore((state) => state.current)
  const isPlaying = usePlayerStore((state) => state.isPlaying)
  const position = usePlayerStore((state) => state.position)
  const duration = usePlayerStore((state) => state.duration)
  const hasError = usePlayerStore((state) => state.hasError)

  return (
    <section
      aria-label={t("player.label")}
      // Deep palette gradient: follows the active palette in light and dark mode.
      style={{ background: "linear-gradient(135deg, var(--p-deep), var(--p-w2))" }}
      className="relative grid grid-cols-1 items-center gap-5 overflow-hidden rounded-2xl p-5 text-primary-foreground sm:grid-cols-[auto_1fr]"
    >
      {track ? (
        <MusicCover seed={track.song.id} title={track.song.title} size="xl" />
      ) : (
        <div className="grid size-24 place-items-center rounded-2xl bg-primary-foreground/10 sm:size-32">
          <Disc3 className="size-12 sm:size-14" />
        </div>
      )}

      <div className="min-w-0">
        <small className="opacity-75">
          {t("player.nowPlaying")}
          {track && ` · ${tc(`kinds.${track.kind}`)}`}
        </small>
        <h2 className="truncate text-xl font-bold [font-family:var(--ui-display)]">
          {track ? track.title : t("player.nothing")}
        </h2>
        {track && (
          <small className="block truncate opacity-75">
            {track.song.title}
            {track.song.genre && ` · ${track.song.genre}`}
          </small>
        )}
        {hasError && <p className="mt-1 text-sm font-medium text-health">{t("player.error")}</p>}

        {track && (
          <>
            <div className="my-3 flex items-center gap-3">
              <span className="min-w-10 text-xs tabular-nums opacity-80">{formatDuration(position)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.floor(duration))}
                step={1}
                value={Math.floor(position)}
                onChange={(e) => playerControls.seek(Number(e.target.value))}
                aria-label={t("player.seek")}
                className="h-1.5 flex-1 cursor-pointer accent-health"
              />
              <span className="min-w-10 text-right text-xs tabular-nums opacity-80">{formatDuration(duration)}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={playerControls.previous}
                aria-label={t("player.previous")}
                className="grid size-10 place-items-center rounded-full bg-primary-foreground/15 transition-colors hover:bg-primary-foreground/25 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-foreground/50"
              >
                <SkipBack className="size-4.5" />
              </button>
              <button
                type="button"
                onClick={playerControls.toggle}
                aria-label={isPlaying ? t("player.pause") : t("player.play")}
                className="grid size-13 place-items-center rounded-full bg-health text-deep transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-foreground/50"
              >
                {isPlaying ? <Pause className="size-5.5" /> : <Play className="size-5.5" />}
              </button>
              <button
                type="button"
                onClick={playerControls.next}
                aria-label={t("player.next")}
                className="grid size-10 place-items-center rounded-full bg-primary-foreground/15 transition-colors hover:bg-primary-foreground/25 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-foreground/50"
              >
                <SkipForward className="size-4.5" />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
