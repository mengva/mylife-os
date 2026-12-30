"use client"

import { useMemo } from "react"
import { Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER } from "@/components/common/highlight"
import { MusicCover } from "@/components/music/music-cover"
import { usePlayerStore } from "@/features/music/player"
import { formatDayHeading } from "@/lib/dates/dates"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { formatDuration } from "@/lib/music/music-format"
import { COMMON_NS, KNOWN_SOURCES, NS } from "../history.constants"
import type { HistoryEntry } from "../history.types"
import { groupByDay, relativeDay } from "../history.utils"
import { HistoryStatusBadge } from "./history-status-badge"

interface Props {
  entries: HistoryEntry[]
  onRemove: (entry: HistoryEntry) => void
}

/** Listens under a heading for each calendar day. */
export function HistoryList({ entries, onRemove }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  // The song that plays now is saved as "stopped" until it ends.
  const playingId = usePlayerStore((state) => (state.isPlaying ? state.listenId : null))

  const days = useMemo(() => groupByDay(entries), [entries])
  const timeFormat = useMemo(
    () => createDateFormat(intlLocale(locale, "en-GB"), { hour: "2-digit", minute: "2-digit" }),
    [locale],
  )

  /** "Listened to the end (3:45)", or how far it got. */
  const listenEnd = ({ status, lastPosition, trackSeconds }: HistoryEntry) => {
    const position = formatDuration(lastPosition)
    if (status === "COMPLETED") return t("reached.end", { length: position })
    if (trackSeconds === null) return t("reached.position", { position })
    return t("reached.positionOf", { position, length: formatDuration(trackSeconds) })
  }
  const listenedFor = (seconds: number) =>
    seconds < 60
      ? t("listened.seconds", { seconds })
      : t("listened.minutes", { minutes: Math.floor(seconds / 60), seconds: seconds % 60 })

  return (
    <div className="space-y-5">
      {days.map((day) => {
        const relative = relativeDay(day.key)
        return (
          <section key={day.key}>
            <h2 className="mb-1.5 px-2.5 text-sm font-semibold text-muted-foreground">
              {relative ? t(relative) : formatDayHeading(day.key, locale)}
            </h2>
            <ul className="space-y-1">
              {day.entries.map((entry) => (
                <li
                  key={entry.id}
                  className={cn("grid grid-cols-[44px_1fr_auto] items-center gap-3 rounded-xl px-2.5 py-2 transition-colors", HIGHLIGHT_ON_HOVER)}
                >
                  <MusicCover seed={entry.song.id} title={entry.song.title} imageUrl={entry.song.coverUrl} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <b className="truncate font-semibold">{entry.song.title}</b>
                      <HistoryStatusBadge status={entry.id === playingId ? "PLAYING" : entry.status} />
                    </div>
                    <small className="block truncate text-muted-foreground tabular-nums">
                      {timeFormat.format(new Date(entry.startedAt))}
                      {entry.source && KNOWN_SOURCES.includes(entry.source) && ` · ${tc(`sources.${entry.source}`)}`}
                    </small>
                    <p className="text-sm tabular-nums">
                      {listenEnd(entry)} · {listenedFor(entry.listenedSeconds)}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={entry.completionRate}
                        aria-label={t("progress", { percent: entry.completionRate })}
                      >
                        <i className="block h-full rounded-full bg-primary" style={{ width: `${entry.completionRate}%` }} />
                      </div>
                      <span aria-hidden="true" className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                        {entry.completionRate}%
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemove(entry)}
                    aria-label={t("remove", { title: entry.song.title })}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
