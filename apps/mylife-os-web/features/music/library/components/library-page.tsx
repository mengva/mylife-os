"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Disc3, History, Search, Upload } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Loading } from "@/components/common/loading"
import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { MusicChip } from "@/components/music/music-chip"
import { AUDIO_KINDS, LIBRARY_SORTS, type AudioKind, type LibrarySort } from "@workspace/shared/schema/music"
import { FolderFilter, useFolderFilter } from "@/features/music/folders"
import { SongEditDialog } from "@/features/music/songs"
import { playerControls, usePlayerStore, type PlayerQueue } from "@/features/music/player"
import { useLibrary } from "../hooks/use-library"
import { useTrackDownload } from "../hooks/use-track-download"
import { COMMON_NS, LIBRARY_PAGE_SIZE, LIBRARY_QUEUE_ID, NS, SEARCH_DEBOUNCE_MS, UPLOAD_HREF } from "../library.constants"
import type { LibraryTab, LibraryTrack } from "../library.types"
import { LibraryPager } from "@/components/music/library-pager"
import { LibraryStats } from "./library-stats"
import { ListeningHistoryList } from "./listening-history-list"
import { NowPlayingCard } from "./now-playing-card"
import { TrackList } from "./track-list"

const queueOf = (tracks: LibraryTrack[]): PlayerQueue => ({ source: "LIBRARY", id: LIBRARY_QUEUE_ID, tracks })

export default function LibraryPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [tab, setTab] = useState<LibraryTab>("tracks")
  const [kind, setKind] = useState<AudioKind | undefined>(undefined)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<LibrarySort>("newest")
  const { folders, folderId, setFolderId } = useFolderFilter()
  const [page, setPage] = useState(1)
  const [editingSongId, setEditingSongId] = useState<string | null>(null)

  // Debounce the search box so every key press does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  const { tracks, total, isLoading, isError, refetch, reload, stats } = useLibrary({ kind, search, folderId, sort, page })
  const download = useTrackDownload(reload)
  const currentId = usePlayerStore((state) => state.current?.id ?? null)
  const isPlaying = usePlayerStore((state) => state.isPlaying)

  // "Next" and "previous" follow the list as it is on the screen. While it loads the earlier one stays.
  useEffect(() => {
    if (tracks.length > 0) playerControls.setQueue(queueOf(tracks))
  }, [tracks])

  const hasFilter = Boolean(kind || search.trim() || folderId)
  const libraryEmpty = stats?.totalAudios === 0

  const selectKind = (value: AudioKind | undefined) => {
    setKind(value)
    setPage(1)
    setTab("tracks")
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Link href={UPLOAD_HREF} className={buttonVariants()}>
            <Upload className="size-4" />
            {t("upload")}
          </Link>
        }
      />

      <NowPlayingCard onEdit={setEditingSongId} />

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

      <FolderFilter
        folders={folders}
        folderId={folderId}
        onSelect={(id) => {
          setFolderId(id)
          setPage(1)
          setTab("tracks")
        }}
      />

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
            <EmptyState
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
              currentId={currentId}
              isPlaying={isPlaying}
              onDownload={(track) => void download(track)}
              onEdit={setEditingSongId}
              onPlay={(track) =>
                // Also when it was started from a playlist: that goes on afterwards.
                track.id === currentId ? playerControls.toggle() : playerControls.play(track, queueOf(tracks))
              }
            />
            <LibraryPager page={page} total={total} pageSize={LIBRARY_PAGE_SIZE} onPage={setPage} />
          </>
        )}
      </section>

      {editingSongId && <SongEditDialog key={editingSongId} songId={editingSongId} onClose={() => setEditingSongId(null)} />}
    </div>
  )
}
