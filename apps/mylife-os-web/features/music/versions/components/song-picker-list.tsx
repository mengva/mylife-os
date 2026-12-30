"use client"

import { Music2, Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { Input } from "@workspace/ui/components/input"
import { SONG_SEARCH_MAX_LENGTH } from "@workspace/shared/schema/music"
import { HIGHLIGHT_ON_HOVER, HIGHLIGHTED } from "@/components/common/highlight"
import { MusicCover } from "@/components/music/music-cover"
import { LibraryPager } from "@/components/music/library-pager"
import { NS, SONG_PICKER_PAGE_SIZE } from "../versions.constants"
import type { VersionSong } from "../versions.types"

interface Props {
  songs: VersionSong[]
  total: number
  page: number
  search: string
  selectedId: string | null
  onSearch: (search: string) => void
  onPage: (page: number) => void
  onSelect: (songId: string) => void
}

export function SongPickerList({ songs, total, page, search, selectedId, onSearch, onPage, onSelect }: Props) {
  const { t } = useT(NS)
  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <Music2 className="size-4.5" />
        {t("songs")}
        <small className="ml-auto font-normal text-muted-foreground [font-family:var(--ui-font)]">{total}</small>
      </h2>
      <label className="relative mb-3 block">
        <span className="sr-only">{t("searchSongs")}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={t("searchSongs")}
          maxLength={SONG_SEARCH_MAX_LENGTH}
          className="h-10 rounded-xl pl-9"
        />
      </label>
      {songs.length === 0 && <p className="py-6 text-center text-muted-foreground">{t("noMatch")}</p>}
      <div className="space-y-0.5">
        {songs.map((song) => (
          <button
            key={song.id}
            type="button"
            onClick={() => onSelect(song.id)}
            aria-current={song.id === selectedId}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              song.id === selectedId ? HIGHLIGHTED : HIGHLIGHT_ON_HOVER,
            )}
          >
            <MusicCover seed={song.id} title={song.title} imageUrl={song.cover?.thumbnailUrl} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{song.title}</b>
              <small className="block truncate text-muted-foreground">
                {t("versionCount", { count: song.versionCount })}
              </small>
            </div>
          </button>
        ))}
      </div>
      <LibraryPager page={page} total={total} pageSize={SONG_PICKER_PAGE_SIZE} onPage={onPage} />
    </section>
  )
}
