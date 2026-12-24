"use client"

import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"

/** Card shown when a music page could not load its data, with a retry button. */
export function MusicLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useT("music/common")
  return (
    <div className="rounded-2xl bg-card py-8 text-center">
      <p className="mb-3 text-sm text-destructive">{t("loadError")}</p>
      <Button variant="outline" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  )
}
