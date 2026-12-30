"use client"

import type { ReactNode } from "react"
import { ListMusic } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { HIGHLIGHT_ON_HOVER, HIGHLIGHTED } from "@/components/common/highlight"
import { formatDuration } from "@/lib/music/music-format"
import { NS } from "../playlists.constants"
import type { PlaylistSummary } from "../playlists.types"
import { PlaylistCover } from "./playlist-cover"

interface Props {
  playlists: PlaylistSummary[]
  selectedId: string | null
  onSelect: (id: string) => void
  /** The "new playlist" form, while it is open. */
  form: ReactNode
}

export function PlaylistList({ playlists, selectedId, onSelect, form }: Props) {
  const { t } = useT(NS)

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <ListMusic className="size-4.5" />
        {t("mine")}
        <small className="ml-auto font-normal text-muted-foreground [font-family:var(--ui-font)]">{playlists.length}</small>
      </h2>

      {form}

      {playlists.length === 0 && <p className="py-6 text-center text-muted-foreground">{t("none")}</p>}
      <div className="space-y-0.5">
        {playlists.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p.id)}
            aria-current={p.id === selectedId}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              p.id === selectedId ? HIGHLIGHTED : HIGHLIGHT_ON_HOVER,
            )}
          >
            <PlaylistCover songs={p.coverSongs} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{p.name}</b>
              <small className="block truncate text-muted-foreground">
                {t("trackCount", { count: p.trackCount })} · {formatDuration(p.totalDurationSeconds)}
              </small>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
