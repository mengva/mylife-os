"use client"

import { useMemo, useState } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { getSettingsBackupValidation } from "@/server/packages/schema/settings"
import type { Locale } from "@/server/packages/locale/common"
import { NS, SECTIONS } from "../backup.constants"
import type { BackupSection } from "../backup.types"
import { downloadBackup } from "../backup.utils"

/** Section choice, record counts and the export download. */
export function useBackup(locale: Locale) {
  const { t } = useT(NS)
  const [selected, setSelected] = useState<BackupSection[]>([...SECTIONS])
  const [validationError, setValidationError] = useState<string | null>(null)
  const summaryQuery = trpc.app.settings.backup.summary.useQuery()
  const exportMutation = trpc.app.settings.backup.export.useMutation()
  const schema = useMemo(() => getSettingsBackupValidation(locale).zodValidationExportBackup, [locale])

  const toggle = (section: BackupSection, checked: boolean) => {
    setValidationError(null)
    setSelected((current) =>
      checked ? SECTIONS.filter((s) => s === section || current.includes(s)) : current.filter((s) => s !== section)
    )
  }

  const toggleAll = (checked: boolean) => {
    setValidationError(null)
    setSelected(checked ? [...SECTIONS] : [])
  }

  const exportBackup = async () => {
    // Same shared schema the server uses.
    const parsed = schema.safeParse({ sections: selected })
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? t("export.selectOne"))
      return
    }
    try {
      const result = await runWithToast(exportMutation.mutateAsync(parsed.data), t("error.export"))
      downloadBackup(result.data)
    } catch {
      // The error toast is already shown.
    }
  }

  return {
    summary: summaryQuery.data,
    summaryLoading: summaryQuery.isLoading,
    summaryError: summaryQuery.isError,
    selected,
    toggle,
    toggleAll,
    exporting: exportMutation.isPending,
    validationError,
    exportBackup,
  }
}
