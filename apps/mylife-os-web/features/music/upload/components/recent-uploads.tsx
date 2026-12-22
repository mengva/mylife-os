"use client"

import { History } from "lucide-react"
import { useT } from "next-i18next/client"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { demoSong } from "@/lib/music/music-demo-data"
import { formatFileSize } from "@/lib/music/music-format"
import { NS, RECENT_UPLOADS_SHOWN } from "../upload.constants"
import type { RecentUpload } from "../upload.types"

export function RecentUploads({ items }: { items: RecentUpload[] }) {
  const { t } = useT(NS)
  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <History className="size-4.5" />
        {t("recent")}
      </h2>
      {items.slice(0, RECENT_UPLOADS_SHOWN).map((item) => {
        const songTitle = demoSong(item.songId)?.title ?? ""
        return (
          <div key={item.key} className="flex items-center gap-3 rounded-xl p-2.5">
            <MusicCover seed={item.songId} title={songTitle} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{item.title}</b>
              <small className="block truncate text-muted-foreground">
                {songTitle} · {formatFileSize(item.sizeBytes)}
              </small>
            </div>
            <AudioKindBadge kind={item.kind} />
          </div>
        )
      })}
    </section>
  )
}
