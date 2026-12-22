"use client"

import { FlaskConical } from "lucide-react"
import { useT } from "next-i18next/client"

/** Shown on music pages that still run on demo data (nothing is saved to the server). */
export function DemoDataNotice() {
  const { t } = useT("music/common")
  return (
    <div role="note" className="flex items-start gap-2.5 rounded-xl bg-wants/15 px-4 py-2.5 text-sm text-foreground">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-wants" />
      <span>{t("demoNotice")}</span>
    </div>
  )
}
