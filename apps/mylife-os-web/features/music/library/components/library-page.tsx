"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Disc3, History, Search, Upload } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { MusicChip } from "@/components/music/music-chip"
import { AUDIO_KINDS, LIBRARY_SORTS, type AudioKind, type LibrarySort } from "@/server/packages/schema/music"
import { useAudioPlayer } from "../hooks/use-audio-player"
import { useLibrary, useRecordListen } from "../hooks/use-library"
import { COMMON_NS, LIBRARY_PAGE_SIZE, NS, SEARCH_DEBOUNCE_MS, UPLOAD_HREF } from "../library.constants"
import type { LibraryTab } from "../library.types"
import { LibraryPager } from "./library-pager"
import { LibraryStats } from "./library-stats"
import { ListeningHistoryList } from "./listening-history-list"
import { NowPlayingCard } from "./now-playing-card"
import { TrackList } from "./track-list"

export default function LibraryPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [tab, setTab] = useState<LibraryTab>("tracks")
  const [kind, setKind] = useState<AudioKind | undefined>(undefined)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<LibrarySort>("newest")
  const [page, setPage] = useState(1)

  // Debounce the search box so every key press does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  const { tracks, total, isLoading, isError, refetch, stats } = useLibrary({ kind, search, sort, page })
  const recordListen = useRecordListen()
  const player = useAudioPlayer({ queue: tracks, onListen: recordListen })

  const hasFilter = Boolean(kind || search.trim())
  const libraryEmpty = stats?.totalAudios === 0

  const selectKind = (value: AudioKind | undefined) => {
    setKind(value)
    setPage(1)
    setTab("tracks")
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Link href={UPLOAD_HREF} className={buttonVariants()}>
            <Upload className="size-4" />
            {t("upload")}
          </Link>
        }
      />

      <NowPlayingCard
        track={player.current}
        isPlaying={player.isPlaying}
        position={player.position}
        duration={player.duration}
        hasError={player.hasError}
        onToggle={player.toggle}
        onNext={player.next}
        onPrevious={player.previous}
        onSeek={player.seek}
      />

      <LibraryStats stats={stats} />

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-44 flex-1">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value)
              setTab("tracks")
            }}
            placeholder={t("search")}
            maxLength={100}
            className="h-10 rounded-xl bg-card pl-9"
          />
        </label>
        <NativeSelect
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as LibrarySort)
            setPage(1)
          }}
          aria-label={t("sort.label")}
          className="[&_select]:h-10 [&_select]:rounded-xl [&_select]:bg-card"
        >
          {LIBRARY_SORTS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`sort.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="flex flex-wrap gap-2">
        <MusicChip active={tab === "tracks" && kind === undefined} onClick={() => selectKind(undefined)}>
          {tc("all")} <small>{stats?.totalAudios ?? 0}</small>
        </MusicChip>
        {AUDIO_KINDS.map((value) => (
          <MusicChip key={value} active={tab === "tracks" && kind === value} onClick={() => selectKind(value)}>
            {tc(`kinds.${value}`)} <small>{stats?.kindCounts[value] ?? 0}</small>
          </MusicChip>
        ))}
        <MusicChip active={tab === "history"} onClick={() => setTab("history")} className="sm:ml-auto">
          <History className="size-4" />
          {t("history.title")}
        </MusicChip>
      </div>

      <section className="rounded-2xl bg-card p-4 text-card-foreground md:p-5">
        {tab === "history" ? (
          <ListeningHistoryList />
        ) : isError ? (
          <div className="py-8 text-center">
            <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
            <Button variant="outline" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          </div>
        ) : isLoading ? (
          <Loading />
        ) : tracks.length === 0 ? (
          libraryEmpty && !hasFilter ? (
            <FinanceEmptyState
              icon={Disc3}
              title={t("empty")}
              action={
                <Link href={UPLOAD_HREF} className={buttonVariants()}>
                  <Upload className="size-4" />
                  {t("upload")}
                </Link>
              }
            />
          ) : (
            <p className="py-8 text-center text-muted-foreground">{t("noMatch")}</p>
          )
        ) : (
          <>
            <TrackList
              tracks={tracks}
              currentId={player.current?.id ?? null}
              isPlaying={player.isPlaying}
              onPlay={player.play}
            />
            <LibraryPager page={page} total={total} pageSize={LIBRARY_PAGE_SIZE} onPage={setPage} />
          </>
        )}
      </section>
    </div>
  )
}
