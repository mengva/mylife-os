import { todayDateOnly } from "@/lib/dates/dates"
import type { BackupExport } from "./backup.types"

/** File name such as "mylife-os-backup-2026-12-22.json" (the user's today). */
export const backupFileName = (now = new Date()) => `mylife-os-backup-${todayDateOnly(now)}.json`

/** Saves the export as a JSON file through a temporary object URL. */
export const downloadBackup = (backup: BackupExport, fileName = backupFileName()) => {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
