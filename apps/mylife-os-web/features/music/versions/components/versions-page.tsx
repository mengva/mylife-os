"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { GitBranchPlus, Music2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { MusicChip } from "@/components/music/music-chip"
import { MusicCover } from "@/components/music/music-cover"
import { MusicLoadError } from "@/components/music/music-load-error"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useSaveVersion, useSongVersions, useVersionSongs } from "../hooks/use-versions"
import { NS, SEARCH_DEBOUNCE_MS, SONGS_HREF } from "../versions.constants"
import type { VersionViewMode } from "../versions.types"
import { SongPickerList } from "./song-picker-list"
import { VersionEditor } from "./version-editor"
import { VersionViewer } from "./version-viewer"

export default function VersionsPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()

  const [searchInput, setSearchInput] = useState("")
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)
  const [page, setPage] = useState(1)
  // null = nothing picked yet: the first song of the list, and the latest version.
  const [pickedSongId, setPickedSongId] = useState<string | null>(null)
  const [pickedVersion, setPickedVersion] = useState<number | null>(null)
  const [compareWith, setCompareWith] = useState<number | null>(null)
  const [mode, setMode] = useState<VersionViewMode>("lyrics")
  const [editing, setEditing] = useState(false)

  const list = useVersionSongs(search, page)
  const songId = pickedSongId ?? list.songs[0]?.id ?? null
  const detail = useSongVersions(songId)
  const saveVersion = useSaveVersion()

  const song = detail.data?.song
  // The API returns the newest first; the chips read v1, v2, v3…
  const versions = useMemo(() => [...(detail.data?.versions ?? [])].reverse(), [detail.data])
  const latest = versions[versions.length - 1]
  const current = versions.find((v) => v.versionNumber === pickedVersion) ?? latest

  const dateFormat = useMemo(
    () => createDateFormat(intlLocale(locale, "en-GB"), { day: "numeric", month: "short", year: "numeric" }),
    [locale],
  )

  const showVersion = (versionNumber: number | null) => {
    setPickedVersion(versionNumber)
    if (versionNumber === null || compareWith === versionNumber) setCompareWith(null)
  }

  const selectSong = (id: string) => {
    setPickedSongId(id)
    showVersion(null)
    setEditing(false)
  }

  const startEditing = () => {
    // Keep this song open while writing, whatever happens to the list.
    setPickedSongId(songId)
    setEditing(true)
  }

  const header = (
    <FinancePageHeader
      title={t("title")}
      subtitle={t("subtitle")}
      actions={
        <Button onClick={startEditing} disabled={editing || !song}>
          <GitBranchPlus className="size-4" />
          {t("newVersion")}
        </Button>
      }
    />
  )

  if (list.isError || list.isLoading || (list.total === 0 && !search.trim() && !pickedSongId)) {
    return (
      <div className="space-y-5">
        {header}
        {list.isError ? (
          <MusicLoadError onRetry={() => void list.refetch()} />
        ) : list.isLoading ? (
          <Loading />
        ) : (
          <FinanceEmptyState
            icon={Music2}
            title={t("noSongs")}
            action={
              <Link href={SONGS_HREF} className={buttonVariants()}>
                {t("openSongs")}
              </Link>
            }
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {header}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
        <SongPickerList
          songs={list.songs}
          total={list.total}
          page={page}
          search={searchInput}
          selectedId={songId}
          onSearch={(value) => {
            setSearchInput(value)
            setPage(1)
          }}
          onPage={setPage}
          onSelect={selectSong}
        />

        {detail.isError ? (
          <MusicLoadError onRetry={() => void detail.refetch()} />
        ) : !song ? (
          songId && <Loading />
        ) : (
          <section className="min-w-0 rounded-2xl bg-card p-5 text-card-foreground">
            <div className="mb-4 flex items-center gap-4">
              <MusicCover seed={song.id} title={song.title} size="lg" imageUrl={song.coverUrl} />
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold [font-family:var(--ui-display)]">{song.title}</h2>
                <p className="line-clamp-2 text-muted-foreground">
                  {[...song.styles, current && t("lineCount", { count: current.lyrics.split("\n").length })]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>

            {versions.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {versions.map((version) => (
                  <MusicChip
                    key={version.id}
                    active={version === current}
                    // The editor starts from the open version; switching would throw its text away.
                    disabled={editing}
                    className="disabled:opacity-50"
                    onClick={() => showVersion(version.versionNumber)}
                  >
                    v{version.versionNumber}
                    {version === latest && <small className="text-[11px]">{t("latest")}</small>}
                  </MusicChip>
                ))}
              </div>
            )}

            {editing ? (
              <VersionEditor
                key={song.id}
                songId={song.id}
                baseVersion={current?.versionNumber ?? null}
                initialLyrics={current?.lyrics ?? ""}
                onCancel={() => setEditing(false)}
                onSave={async (input) => {
                  await saveVersion(input)
                  showVersion(null)
                  setEditing(false)
                }}
              />
            ) : current ? (
              <VersionViewer
                songId={song.id}
                versions={versions}
                current={current}
                mode={mode}
                compareWith={compareWith}
                dateFormat={dateFormat}
                onModeChange={setMode}
                onCompareChange={setCompareWith}
              />
            ) : (
              <p className="py-8 text-center text-muted-foreground">{t("noVersions")}</p>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
