"use client"

import { Folder, Heart } from "lucide-react"
import { useT } from "next-i18next/client"
import { MusicCover } from "@/components/music/music-cover"
import { NS } from "../songs.constants"
import type { SongSummary } from "../songs.types"
import { SongStyleChips } from "./song-style-chips"
import { formatMomentDay } from "@/lib/dates/dates"

interface Props {
  song: SongSummary
  onOpen: () => void
}

export function SongCard({ song, onOpen }: Props) {
  const { t } = useT(NS)
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-left text-card-foreground transition-colors hover:border-primary hover:bg-tint focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex items-start gap-3">
        <MusicCover seed={song.id} title={song.title} imageUrl={song.cover?.thumbnailUrl} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold [font-family:var(--ui-display)]">{song.title}</h3>
          <SongStyleChips styles={song.styles} max={3} className="mt-1" />
        </div>
        {song.isFavorite && (
          <>
            <Heart className="size-4.5 shrink-0 fill-current text-destructive" aria-hidden="true" />
            <span className="sr-only">{t("favorite")}</span>
          </>
        )}
      </div>
      <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{song.lyricsPreview}</p>
      {song.folder && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Folder className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{song.folder.name}</span>
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("versions", { count: song.versionCount })} · {t("updated", { date: formatMomentDay(song.updatedAt) })}
      </p>
    </button>
  )
}
