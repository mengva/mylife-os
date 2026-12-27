"use client"

import { Database, Download, Loader2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { LoadError } from "@/components/common/load-error"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useBackup } from "../hooks/use-backup"
import { NS, SECTIONS } from "../backup.constants"
import { BackupSectionOption } from "./backup-section-option"
import { BackupSecurityCard } from "./backup-security-card"

export default function BackupPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { summary, summaryError, refetchSummary, selected, toggle, toggleAll, exporting, validationError, exportBackup } =
    useBackup(locale)

  const allSelected = selected.length === SECTIONS.length

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-primary" aria-hidden="true">
              <Database className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold">{t("export.title")}</h2>
              <p className="text-sm text-muted-foreground">{t("export.hint")}</p>
            </div>
          </div>

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={allSelected}
              indeterminate={selected.length > 0 && !allSelected}
              disabled={exporting}
              onCheckedChange={(checked) => toggleAll(checked)}
            />
            {t("export.selectAll")}
          </label>

          <div className="grid gap-3 md:grid-cols-2" role="group" aria-label={t("export.title")}>
            {SECTIONS.map((section) => (
              <BackupSectionOption
                key={section}
                section={section}
                checked={selected.includes(section)}
                count={summary?.[section]}
                disabled={exporting}
                onChange={(checked) => toggle(section, checked)}
              />
            ))}
          </div>

          {summaryError && <LoadError message={t("error.load")} onRetry={() => void refetchSummary()} />}
          {validationError && (
            <p role="alert" className="text-sm text-destructive">
              {validationError}
            </p>
          )}

          <div className="flex justify-end border-t border-border pt-5">
            <Button type="button" onClick={exportBackup} disabled={exporting || selected.length === 0}>
              {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {exporting ? t("export.downloading") : t("export.download")}
            </Button>
          </div>
        </section>

        <BackupSecurityCard />
      </div>
    </div>
  )
}
