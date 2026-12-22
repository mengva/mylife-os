"use client"

import { useCallback } from "react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { DemoDataNotice } from "@/components/music/demo-data-notice"
import { useDemoUpload } from "../hooks/use-demo-upload"
import { NS } from "../upload.constants"
import { RecentUploads } from "./recent-uploads"
import { UploadDropZone } from "./upload-drop-zone"
import { UploadQueue } from "./upload-queue"
import { UploadSettingsForm } from "./upload-settings-form"

export default function UploadPage() {
  const { t } = useT(NS)
  const onAllDone = useCallback(() => toast.success(t("toast.done")), [t])
  const upload = useDemoUpload(onAllDone)

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinancePageHeader title={t("title")} subtitle={t("subtitle")} />
      <DemoDataNotice />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
        <UploadSettingsForm settings={upload.settings} onChange={upload.setSettings} />
        <div className="flex min-w-0 flex-col gap-4">
          <UploadDropZone onFiles={upload.add} />
          <UploadQueue
            queue={upload.queue}
            running={upload.running}
            waitingCount={upload.waitingCount}
            hasFinished={upload.hasFinished}
            onRemove={upload.remove}
            onClearFinished={upload.clearFinished}
            onStart={upload.start}
          />
          <RecentUploads items={upload.recent} />
        </div>
      </div>
    </div>
  )
}
