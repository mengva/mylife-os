"use client"

import { Music2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { MusicCover } from "@/components/music/music-cover"
import { DEMO_SONGS } from "@/lib/music/music-demo-data"
import { NS } from "../versions.constants"

interface Props {
  selectedId: string
  versionCount: (songId: string) => number
  onSelect: (songId: string) => void
}

export function SongPickerList({ selectedId, versionCount, onSelect }: Props) {
  const { t } = useT(NS)
  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <Music2 className="size-4.5" />
        {t("songs")}
        <small className="ml-auto font-normal text-muted-foreground [font-family:var(--ui-font)]">{DEMO_SONGS.length}</small>
      </h2>
      <div className="space-y-0.5">
        {DEMO_SONGS.map((song) => (
          <button
            key={song.id}
            type="button"
            onClick={() => onSelect(song.id)}
            aria-current={song.id === selectedId}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              song.id === selectedId && "bg-brand-soft",
            )}
          >
            <MusicCover seed={song.id} title={song.title} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{song.title}</b>
              <small className="block truncate text-muted-foreground">
                {t("versionCount", { count: versionCount(song.id) })}
              </small>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
