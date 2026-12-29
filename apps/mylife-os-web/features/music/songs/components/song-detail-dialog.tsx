"use client"

import { Copy, Download, Folder, ListPlus, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import { FavoriteButton } from "@/components/music/favorite-button"
import { MusicCover } from "@/components/music/music-cover"
import { NS } from "../songs.constants"
import type { SongDetail } from "../songs.types"
import { SongStyleChips } from "./song-style-chips"
import { formatMomentDay } from "@/lib/dates/dates"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  song: SongDetail | undefined
  isLoading: boolean
  isError: boolean
  onEdit: () => void
  onDelete: () => void
  /** Opens the playlists to add the song's audio to. */
  onSave: () => void
  /** Saves the song's audio on the device. */
  onDownload: () => void
  isDownloading: boolean
}

/** A song's full lyrics, with heart, save to a playlist, download, edit, delete and copy. */
export function SongDetailDialog({ open, onOpenChange, song, isLoading, isError, onEdit, onDelete, onSave, onDownload, isDownloading }: Props) {
  const { t } = useT(NS)

  const copy = async () => {
    if (!song) return
    try {
      await navigator.clipboard.writeText(`${song.title}\n\n${song.lyrics}`)
      toast.success(t("detail.copied"))
    } catch {
      toast.error(t("error.copy"))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col sm:max-w-2xl">
        {!song ? (
          <>
            <DialogHeader>
              <DialogTitle className="sr-only">{t("detail.loading")}</DialogTitle>
            </DialogHeader>
            {isError ? <p className="py-8 text-center text-sm text-destructive">{t("detail.loadError")}</p> : isLoading && <Loading />}
          </>
        ) : (
          <>
            {/* Only this part scrolls, so the buttons below stay visible with long lyrics. */}
            <div className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
              <DialogHeader>
                <div className="flex items-start gap-3 pr-8">
                  {/* An uploaded cover is shown larger; without one the gradient keeps its usual size. */}
                  <MusicCover seed={song.id} title={song.title} size={song.cover ? "xl" : "lg"} imageUrl={song.cover?.url} />
                  <div className="min-w-0">
                    <DialogTitle className="text-xl wrap-anywhere [font-family:var(--ui-display)]">{song.title}</DialogTitle>
                    <DialogDescription className="sr-only">{song.styles.join(", ")}</DialogDescription>
                    <SongStyleChips styles={song.styles} wrap className="mt-1.5" />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {song.versionCount > 0 && <>{t("detail.version", { version: song.versionNumber })} · </>}
                      {t("updated", { date: formatMomentDay(song.updatedAt) })}
                    </p>
                    {song.folder && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="wrap-anywhere">{song.folder.name}</span>
                      </p>
                    )}
                  </div>
                </div>
              </DialogHeader>

              {song.lyrics ? (
                <div className="wrap-anywhere whitespace-pre-wrap rounded-xl bg-muted p-4 leading-relaxed text-foreground">{song.lyrics}</div>
              ) : (
                <p className="rounded-xl bg-muted p-4 text-muted-foreground">{t("detail.noLyrics")}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FavoriteButton songId={song.id} title={song.title} isFavorite={song.isFavorite} showLabel />
              <Button
                variant="outline"
                onClick={onSave}
                disabled={song.audioCount === 0}
                aria-describedby={song.audioCount === 0 ? "song-save-hint" : undefined}
              >
                <ListPlus className="size-4" />
                {t("detail.save")}
              </Button>
              <Button
                variant="outline"
                onClick={onDownload}
                disabled={song.audioCount === 0 || isDownloading}
                aria-describedby={song.audioCount === 0 ? "song-save-hint" : undefined}
              >
                <Download className="size-4" />
                {t("detail.download")}
              </Button>
              {song.audioCount === 0 && (
                <small id="song-save-hint" className="text-muted-foreground">
                  {t("detail.saveNeedsAudio")}
                </small>
              )}
            </div>

            <DialogFooter className="flex-row flex-wrap justify-end">
              <Button variant="outline" onClick={copy} disabled={!song.lyrics}>
                <Copy className="size-4" />
                {t("detail.copy")}
              </Button>
              <Button variant="outline" onClick={onDelete} className="text-destructive hover:text-destructive">
                <Trash2 className="size-4" />
                {t("detail.delete")}
              </Button>
              <Button onClick={onEdit}>
                <Pencil className="size-4" />
                {t("detail.edit")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
