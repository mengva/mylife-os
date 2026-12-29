import { clockTime, dayKey, momentOf } from "@/lib/dates/dates"
import type { GalleryItem, GalleryItemChanges } from "./items.types"

export interface GalleryMonth {
  /** First day of the month, "YYYY-MM-DD". */
  day: string
  items: GalleryItem[]
}

/** The items under the month they were taken in, on the user's calendar. The order of the items is kept. */
export function groupByMonth(items: GalleryItem[]): GalleryMonth[] {
  const months = new Map<string, GalleryItem[]>()
  for (const item of items) {
    const day = `${dayKey(item.takenAt).slice(0, 7)}-01`
    const month = months.get(day)
    if (month) month.push(item)
    else months.set(day, [item])
  }
  return [...months].map(([day, monthItems]) => ({ day, items: monthItems }))
}

/** When a file was taken, as far as the device knows; a clock that is ahead counts as now. */
export const takenAtOf = (file: File, now: number = Date.now()): string => {
  const known = file.lastModified > 0 ? file.lastModified : now
  return new Date(Math.min(known, now)).toISOString()
}

/** The link of an item shows it in the size of a screen; with this it is the file that was uploaded. */
export const downloadUrlOf = (url: string): string => `${url}&download=1`

/** What the user recognises an item by. */
export const itemName = ({ caption, fileName }: Pick<GalleryItem, "caption" | "fileName">): string => caption || fileName

export interface GalleryDetails {
  caption: string
  /** "YYYY-MM-DD" and "HH:mm" on the user's clock. */
  day: string
  time: string
}

export const detailsOf = ({ caption, takenAt }: GalleryItem): GalleryDetails => ({
  caption: caption ?? "",
  day: dayKey(takenAt),
  time: clockTime(takenAt),
})

/** Only what was changed: the seconds of a date that was not touched stay as they are. */
export function changesOf(item: GalleryItem, { caption, day, time }: GalleryDetails): GalleryItemChanges {
  const before = detailsOf(item)
  return {
    ...(caption.trim() !== before.caption ? { caption: caption.trim() } : {}),
    ...(day !== before.day || time !== before.time ? { takenAt: day ? momentOf(day, time || "00:00") : "" } : {}),
  }
}
