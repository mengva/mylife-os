"use client"

import { useEffect, useState } from "react"
import { FileUp, Heart, Music2, PenLine, Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Input } from "@workspace/ui/components/input"
import { Loading } from "@/components/common/loading"
import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { MusicChip } from "@/components/music/music-chip"
import { LibraryPager } from "@/components/music/library-pager"
import { FolderFilter, useFolderFilter } from "@/features/music/folders"
import { SaveToPlaylistDialog } from "@/features/music/playlists"
import { SONG_SEARCH_MAX_LENGTH } from "@workspace/shared/schema/music"
import { useSongDownload } from "../hooks/use-song-download"
import { useSongDetail, useSongMutations, useSongs } from "../hooks/use-songs"
import { COMMON_NS, FOLDERS_NS, NS, SEARCH_DEBOUNCE_MS, SONGS_PAGE_SIZE } from "../songs.constants"
import type { SongDetail } from "../songs.types"
import { SongCard } from "./song-card"
import { SongDetailDialog } from "./song-detail-dialog"
import { SongFormDialog } from "./song-form-dialog"
import { SongImportDialog } from "./song-import-dialog"

export default function SongsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const { t: tf } = useT(FOLDERS_NS)

  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const { folders, folderId, setFolderId } = useFolderFilter()
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SongDetail | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [deleting, setDeleting] = useState<SongDetail | null>(null)
  const [savingToPlaylist, setSavingToPlaylist] = useState<SongDetail | null>(null)

  // Debounce the search box so every key press does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  const { songs, total, isLoading, isError, refetch } = useSongs({ search, favoritesOnly, folderId, page })
  const detail = useSongDetail(detailId)
  const { create, update, remove } = useSongMutations()
  const { download, isDownloading } = useSongDownload()


  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const actions = (
    <>
      <Button variant="outline" onClick={() => setImportOpen(true)}>
        <FileUp className="size-4" />
        {t("import")}
      </Button>
      <Button onClick={openNew}>
        <PenLine className="size-4" />
        {t("newSong")}
      </Button>
    </>
  )

  return (
    <div className="space-y-5">
      <PageHeader title={t("title")} subtitle={t("subtitle")} actions={actions} />

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-44 flex-1">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t("search")}
            maxLength={SONG_SEARCH_MAX_LENGTH}
            className="h-10 rounded-xl bg-card pl-9"
          />
        </label>
        <MusicChip
          active={favoritesOnly}
          onClick={() => {
            setFavoritesOnly((only) => !only)
            setPage(1)
          }}
          className="h-10 rounded-xl"
        >
          <Heart className="size-4" aria-hidden="true" />
          {t("favorites")}
        </MusicChip>
        {!isLoading && !isError && <span className="text-sm text-muted-foreground">{t("count", { count: total })}</span>}
      </div>

      <FolderFilter
        folders={folders}
        folderId={folderId}
        onSelect={(id) => {
          setFolderId(id)
          setPage(1)
        }}
        showCounts
      />

      {isError ? (
        <div className="rounded-2xl bg-card py-8 text-center">
          <p className="mb-3 text-sm text-destructive">{t("error.load")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : songs.length === 0 ? (
        search.trim() || favoritesOnly || folderId ? (
          <p className="rounded-2xl bg-card p-10 text-center text-muted-foreground">
            {search.trim() ? t("noMatch") : folderId ? tf("empty") : t("noFavorites")}
          </p>
        ) : (
          <EmptyState icon={Music2} title={t("empty")} action={<div className="flex flex-wrap justify-center gap-2">{actions}</div>} />
        )
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
            {songs.map((song) => (
              <SongCard key={song.id} song={song} onOpen={() => setDetailId(song.id)} />
            ))}
          </div>
          <LibraryPager page={page} total={total} pageSize={SONGS_PAGE_SIZE} onPage={setPage} />
        </>
      )}

      <SongDetailDialog
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
        song={detail.song}
        isLoading={detail.isLoading}
        isError={detail.isError}
        onEdit={() => {
          if (!detail.song) return
          setEditing(detail.song)
          setDetailId(null)
          setFormOpen(true)
        }}
        onDelete={() => detail.song && setDeleting(detail.song)}
        onSave={() => detail.song && setSavingToPlaylist(detail.song)}
        onDownload={() => detail.song && void download(detail.song.id)}
        isDownloading={isDownloading}
      />

      {savingToPlaylist && (
        <SaveToPlaylistDialog key={savingToPlaylist.id} song={savingToPlaylist} onClose={() => setSavingToPlaylist(null)} />
      )}

      <SongFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        song={editing}
        newSongFolderId={folderId}
        onSave={(input) => (editing ? update(editing.id, input) : create(input))}
      />

      <SongImportDialog open={importOpen} onOpenChange={setImportOpen} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("confirmDelete.title")}
        description={t("confirmDelete.description", { name: deleting?.title ?? "" })}
        confirmLabel={t("confirmDelete.confirm")}
        cancelLabel={t("confirmDelete.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove(deleting.id)
            setDeleting(null)
            setDetailId(null)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />
    </div>
  )
}
