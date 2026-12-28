"use client"

import { useState } from "react"
import { History, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicCover } from "@/components/music/music-cover"
import { MusicLoadError } from "@/components/music/music-load-error"
import { LibraryPager } from "@/components/music/library-pager"
import { formatDuration, formatFileSize } from "@/lib/music/music-format"
import { useDeleteUpload, useRecentUploads } from "../hooks/use-uploads"
import { NS, RECENT_UPLOADS_SHOWN } from "../upload.constants"
import type { RecentUpload } from "../upload.types"

/** Every uploaded audio file, newest first, with a way to delete it. */
export function RecentUploads() {
  const { t } = useT(NS)
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState<RecentUpload | null>(null)
  const { items, total, isLoading, isError, refetch } = useRecentUploads(page)
  const remove = useDeleteUpload()

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <History className="size-4.5" />
        {t("recent")}
      </h2>

      {isError ? (
        <MusicLoadError onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t("noRecent")}</p>
      ) : (
        items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 rounded-xl p-2.5">
            <MusicCover seed={item.song.id} title={item.song.title} imageUrl={item.song.coverUrl} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{item.title}</b>
              <small className="block truncate text-muted-foreground">
                {[
                  item.song.title,
                  item.versionNumber !== null && `v${item.versionNumber}`,
                  formatDuration(item.durationSeconds),
                  formatFileSize(item.sizeBytes),
                  item.isPrimary && t("primary"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </div>
            <AudioKindBadge kind={item.kind} className="hidden sm:inline-flex" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleting(item)}
              aria-label={t("deleteAudio", { title: item.title })}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))
      )}
      <LibraryPager page={page} total={total} pageSize={RECENT_UPLOADS_SHOWN} onPage={setPage} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("confirmDelete.title")}
        description={t("confirmDelete.description", { title: deleting?.title ?? "" })}
        confirmLabel={t("confirmDelete.confirm")}
        cancelLabel={t("confirmDelete.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove(deleting.id)
            // The last file of a page is gone: show the page before it.
            if (items.length === 1 && page > 1) setPage(page - 1)
          } catch {
            // The error toast is already shown.
            return false
          }
        }}
      />
    </section>
  )
}
