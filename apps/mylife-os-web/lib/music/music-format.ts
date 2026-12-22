// Formatting helpers shared by every music feature.

const pad = (n: number) => String(n).padStart(2, "0")

/** 214 -> "3:34". Unknown length -> "—". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "—"
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}

/** 8_808_038 -> "8.4 MB". */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB"
  const mb = bytes / (1024 * 1024)
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Total listening time: 7_380 -> { hours: 2, minutes: 3 }. */
export function splitHoursMinutes(seconds: number): { hours: number; minutes: number } {
  const s = Math.max(0, Math.floor(seconds))
  return { hours: Math.floor(s / 3600), minutes: Math.floor((s % 3600) / 60) }
}

/** First visible character of a title, upper-cased (works for Lao text too). */
export function titleInitial(title: string): string {
  const first = [...title.trim()][0]
  return first ? first.toUpperCase() : "♪"
}
