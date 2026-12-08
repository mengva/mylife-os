"use client"

import { Database, Shield, Clock, Download } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function SettingsBackupPage() {
  const { t } = useT("app/layout/translation.sidebar")
  
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.dataBackup")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <Database className="size-6 mb-3 text-brand" />
          <h3>{t("general.dataBackup")}</h3>
          <p className="text-sm text-muted-foreground">{t("general.backupDescription")}</p>
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <button className="flex-1 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-brand/90 transition-colors">
              {t("general.createBackup")}
            </button>
            <button className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-surface transition-colors">
              {t("general.manualBackup")}
            </button>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <Shield className="size-6 mb-3 text-brand" />
          <h3>{t("general.dataSecurity")}</h3>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t("general.dataIsEncrypted")}</p>
            <p className="text-sm text-muted-foreground">{t("general.backupRetention")}: 30 days</p>
            <p className="text-sm text-muted-foreground">{t("general.autoBackup")}: Weekly</p>
          </div>
        </div>
      </div>
      <div className="mt-6 pt-6 border-t border-border">
        <h3 className="font-medium mb-4">{t("general.exportData")}</h3>
        <div className="space-y-3">
          <Download className="size-4 mr-2 text-muted-foreground" /> {/* Export CSV */}
          <span>{t("general.exportCSV")}</span>
          <Download className="size-4 mr-2 text-muted-foreground" /> {/* Export JSON */}
          <span>{t("general.exportJSON")}</span>
          <Download className="size-4 mr-2 text-muted-foreground" /> {/* Export PDF */}
          <span>{t("general.exportPDF")}</span>
        </div>
      </div>
    </div>
  )
}