"use client"

import trpc from "@/lib/trpc/client"
import { setDateSettings, toDateSettings } from "./date-settings"

/**
 * Applies the saved time zone, date format and first day of the week. Returns a key that changes
 * with them, or null until they are known: render the pages below an element with this key, so
 * every date on the screen is written again after a change. When the preferences cannot be
 * loaded, the pages open with the defaults.
 */
export function useDateSettings(enabled: boolean): string | null {
  const { data, failureCount } = trpc.app.settings.preferences.get.useQuery(undefined, { enabled })
  if (!data && failureCount === 0) return null

  const settings = toDateSettings(data)
  setDateSettings(settings)
  return `${settings.timeZone ?? "device"} ${settings.dateFormat} ${settings.weekStartsOn}`
}
