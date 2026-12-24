"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Loading } from "@/components/common/loading"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { MusicLoadError } from "@/components/music/music-load-error"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { getUploadValidation } from "@workspace/shared/schema/music"
import { useAudioUpload } from "../hooks/use-audio-upload"
import { useSongOptions } from "../hooks/use-uploads"
import { NS, SEARCH_DEBOUNCE_MS } from "../upload.constants"
import type { UploadSettings } from "../upload.types"
import { RecentUploads } from "./recent-uploads"
import { UploadDropZone } from "./upload-drop-zone"
import { UploadQueue } from "./upload-queue"
import { UploadSettingsForm } from "./upload-settings-form"

export default function UploadPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [settings, setSettings] = useState<UploadSettings>({
    song: null,
    versionId: "",
    kind: "DEMO",
    title: "",
    isPrimary: false,
  })
  const [searchInput, setSearchInput] = useState("")
  const { songs, isLoading, isError, refetch } = useSongOptions(useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS))
  const song = settings.song ?? songs[0] ?? null

  const upload = useAudioUpload(({ done, failed }) => {
    if (done > 0) toast.success(t("toast.done", { count: done }))
    if (failed > 0) toast.error(t("toast.failed", { count: failed }))
  })

  const start = () => {
    if (!song) return
    const title = getUploadValidation(locale).zodValidationAudioTitle.safeParse(settings.title)
    if (!title.success) {
      toast.error(title.error.issues[0]?.message ?? t("error.upload"))
      return
    }
    // Keep this song chosen: uploading changes the order of the list.
    setSettings((current) => ({ ...current, song: { id: song.id, title: song.title } }))
    void upload.start({
      songId: song.id,
      versionId: settings.versionId || undefined,
      kind: settings.kind,
      title: title.data,
      isPrimary: settings.isPrimary,
    })
  }

  return (
    <div className="space-y-5">
      <FinancePageHeader title={t("title")} subtitle={t("subtitle")} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
        {isError ? (
          <MusicLoadError onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Loading />
        ) : (
          <UploadSettingsForm
            settings={settings}
            song={song}
            songs={songs}
            search={searchInput}
            onSearch={(value) => {
              // A version belongs to one song: keep the song it was chosen for.
              if (song && settings.versionId) setSettings((current) => ({ ...current, song }))
              setSearchInput(value)
            }}
            onChange={setSettings}
          />
        )}
        <div className="flex min-w-0 flex-col gap-4">
          <UploadDropZone onFiles={upload.add} />
          <UploadQueue
            queue={upload.queue}
            running={upload.running}
            waitingCount={upload.waitingCount}
            canStart={song !== null}
            hasFinished={upload.hasFinished}
            onRemove={upload.remove}
            onRetry={upload.retry}
            onClearFinished={upload.clearFinished}
            onStart={start}
          />
          <RecentUploads />
        </div>
      </div>
    </div>
  )
}
