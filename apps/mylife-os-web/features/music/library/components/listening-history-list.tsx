"use client"

import { useState } from "react"
import { History } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Loading } from "@/components/common/loading"
import { MusicCover } from "@/components/music/music-cover"
import { formatDuration } from "@/lib/music/music-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, HISTORY_PAGE_SIZE, NS } from "../library.constants"
import { useListeningHistory } from "../hooks/use-library"
import { LibraryPager } from "./library-pager"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"

const KNOWN_SOURCES = ["LIBRARY", "PLAYLIST", "JOURNAL"]

export function ListeningHistoryList() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const [page, setPage] = useState(1)
  const { entries, total, isLoading, isError, refetch } = useListeningHistory(page, true)

  const dateFormat = createDateFormat(intlLocale(locale, "en-GB"), {
    dateStyle: "medium",
    timeStyle: "short",
  })

  return (
    <div>
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <History className="size-4.5" />
        {t("history.title")}
      </h2>

      {isError ? (
        <div className="py-8 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : entries.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t("history.empty")}</p>
      ) : (
        <ul className="space-y-1">
          {entries.map((entry) => (
            <li key={entry.id} className="grid grid-cols-[44px_1fr] items-center gap-3 px-2.5 py-2 sm:grid-cols-[44px_1fr_auto]">
              <MusicCover seed={entry.song.id} title={entry.song.title} />
              <div className="min-w-0">
                <b className="block truncate font-semibold">{entry.song.title}</b>
                <small className="block truncate text-muted-foreground">
                  {dateFormat.format(new Date(entry.startedAt))}
                  {entry.source && KNOWN_SOURCES.includes(entry.source) && ` · ${tc(`sources.${entry.source}`)}`}
                  {` · ${formatDuration(entry.listenedSeconds)}`}
                </small>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-border"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={entry.completionRate}
                  aria-label={t("history.completed", { percent: entry.completionRate })}
                >
                  <i className="block h-full rounded-full bg-primary" style={{ width: `${entry.completionRate}%` }} />
                </div>
              </div>
              <span className="hidden text-sm text-muted-foreground sm:block">
                {t("history.completed", { percent: entry.completionRate })}
              </span>
            </li>
          ))}
        </ul>
      )}

      <LibraryPager page={page} total={total} pageSize={HISTORY_PAGE_SIZE} onPage={setPage} />
    </div>
  )
}
