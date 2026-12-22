import type { BackupExport } from "./backup.types"

/** File name such as "mylife-os-backup-2026-12-22.json" (local date). */
export const backupFileName = (date = new Date()) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `mylife-os-backup-${y}-${m}-${d}.json`
}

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
