"use client"

import { useRef, useState } from "react"
import { Camera, Images, Upload } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import {
  MEDIA_CHAT_IMAGE_MAX_MB,
  MEDIA_IMAGE_TYPES_LABEL,
  MEDIA_VIDEO_MAX_MB,
  MEDIA_VIDEO_TYPES_LABEL,
} from "@workspace/shared/schema/media"
import { EmptyState } from "@/components/common/empty-state"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import { PageHeader } from "@/components/common/page-header"
import { formatDayParts } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { pickVisualFiles, visualFileError } from "@/lib/media/visual-files"
import { useGallery, useGalleryMutations } from "../hooks/use-gallery"
import { useGalleryDownload } from "../hooks/use-gallery-download"
import { useGalleryUploads } from "../hooks/use-gallery-uploads"
import { GALLERY_FILTER_KEYS, MAX_FILES_AT_ONCE, NS, type GalleryFilter } from "../items.constants"
import type { GalleryItem } from "../items.types"
import { groupByMonth, itemName } from "../items.utils"
import { CameraDialog } from "./camera-dialog"
import { GalleryTile } from "./gallery-tile"
import { GalleryUploads } from "./gallery-uploads"
import { GalleryViewer } from "./gallery-viewer"

export default function GalleryPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const input = useRef<HTMLInputElement>(null)
  const [filter, setFilter] = useState<GalleryFilter>("all")
  const [issues, setIssues] = useState<string[]>([])
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<GalleryItem | null>(null)
  const gallery = useGallery(filter)
  const { save, remove, isSaving } = useGalleryMutations()
  const download = useGalleryDownload(gallery.reload)
  const { uploads, addFiles, ...uploadActions } = useGalleryUploads()

  const choose = (chosen: File[]) => {
    if (chosen.length === 0) return
    const limit = t("limit", { max: MAX_FILES_AT_ONCE })
    const picked = pickVisualFiles(chosen, MAX_FILES_AT_ONCE, (file) => visualFileError(file, locale), limit)
    setIssues(picked.issues)
    addFiles(picked.files)
  }

  const actions = (
    <>
      <Button type="button" variant="outline" onClick={() => setIsCameraOpen(true)}>
        <Camera className="size-4" aria-hidden="true" />
        {t("camera.title")}
      </Button>
      <Button type="button" onClick={() => input.current?.click()}>
        <Upload className="size-4" aria-hidden="true" />
        {t("upload")}
      </Button>
    </>
  )

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} actions={actions} />
      <input
        ref={input}
        type="file"
        accept="image/*,video/*"
        multiple
        // Opened by the button above, the only one a screen reader should find.
        className="hidden"
        onChange={(event) => {
          choose([...(event.target.files ?? [])])
          event.target.value = "" // the same file can be chosen again
        }}
      />

      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filters")}>
          {GALLERY_FILTER_KEYS.map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={key === filter ? "default" : "outline"}
              aria-pressed={key === filter}
              onClick={() => setFilter(key)}
            >
              {t(`filter.${key}`)}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {t("hint", {
            images: MEDIA_IMAGE_TYPES_LABEL,
            imageMb: MEDIA_CHAT_IMAGE_MAX_MB,
            videos: MEDIA_VIDEO_TYPES_LABEL,
            videoMb: MEDIA_VIDEO_MAX_MB,
          })}
        </p>
      </div>

      {issues.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-2xl border border-border bg-card p-4 text-sm text-destructive">
          {issues.map((issue, index) => (
            <li key={index} className="wrap-anywhere">
              {issue}
            </li>
          ))}
        </ul>
      )}
      {uploads.length > 0 && <GalleryUploads uploads={uploads} onRetry={uploadActions.retry} onRemove={uploadActions.remove} />}

      {gallery.isError ? (
        <LoadError message={t("loadError")} onRetry={gallery.refetch} />
      ) : gallery.isLoading ? (
        <Loading />
      ) : gallery.items.length === 0 ? (
        <EmptyState icon={Images} title={t(`empty.${filter}`)} />
      ) : (
        <>
          {groupByMonth(gallery.items).map(({ day, items }) => (
            <section key={day} aria-labelledby={`month-${day}`} className="space-y-3">
              <h2 id={`month-${day}`} className="text-lg font-semibold">
                {formatDayParts(day, locale, { month: "long", year: "numeric" })}
              </h2>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {items.map((item) => (
                  <li key={item.id}>
                    <GalleryTile item={item} onOpen={() => setOpenId(item.id)} onExpired={gallery.refetch} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {gallery.hasMore && (
            <div className="flex justify-center">
              <Button type="button" variant="outline" disabled={gallery.isLoadingMore} onClick={gallery.loadMore}>
                {t("loadMore")}
              </Button>
            </div>
          )}
        </>
      )}

      <CameraDialog open={isCameraOpen} onOpenChange={setIsCameraOpen} onSave={(photo) => choose([photo])} />
      <GalleryViewer
        items={gallery.items}
        // The question about deleting takes its place; it comes back when the answer is no.
        openId={pendingDelete ? null : openId}
        onOpen={setOpenId}
        onNearEnd={gallery.loadMore}
        onExpired={gallery.refetch}
        onSave={save}
        onDownload={(item) => void download(item)}
        onDelete={setPendingDelete}
        isSaving={isSaving}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("deleteTitle", { name: pendingDelete ? itemName(pendingDelete) : "" })}
        description={t("deleteDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!pendingDelete) return
          await remove(pendingDelete).then(
            () => setOpenId(null),
            () => undefined // the error toast is already shown
          )
        }}
      />
    </div>
  )
}
