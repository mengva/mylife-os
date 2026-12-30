"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useChangeLanguage } from "next-i18next/client"
import { useTheme } from "@/components/theme/theme-provider"
import { getStoredDeviceId, setStoredDeviceId } from "@/lib/device/device-crypto"
import { LOCALE_COOKIE } from "@/lib/i18n/languages"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import trpc from "@/lib/trpc/client"
import { forgetEarlierUser } from "./forget-earlier-user"
import { savedAppearance } from "./saved-appearance"

/**
 * Every way to sign in calls this after the server accepted it, before it opens the dashboard,
 * with the device id of the answer.
 */
export function useStartSession() {
  const queryClient = useQueryClient()
  const utils = trpc.useUtils()
  const localeInUse = useAppLocale()
  const changeLanguage = useChangeLanguage(LOCALE_COOKIE)
  const { setTheme } = useTheme()

  const applySavedAppearance = async () => {
    try {
      const saved = await utils.app.settings.preferences.get.fetch(undefined, { staleTime: 0, retry: false })
      const { locale, theme } = savedAppearance(saved)
      if (theme) setTheme(theme)
      if (locale && locale !== localeInUse) await changeLanguage(locale)
    } catch {
      // Only how the app looks: signing in goes on with what this browser shows now.
    }
  }

  return async (deviceId?: string): Promise<void> => {
    // A browser keeps the device id of the account that signed in last, and each account has its
    // own. Another id: this user is new here, or somebody else used the browser in between.
    // The same id: keep what was chosen here, the menus at the top do not save to the account.
    const isOtherUser = !!deviceId && deviceId !== (await getStoredDeviceId())
    if (deviceId) await setStoredDeviceId(deviceId)
    forgetEarlierUser(queryClient)
    if (isOtherUser) await applySavedAppearance()
    // `reset`, not `invalidate`: that keeps the session of the user before until the answer comes.
    await utils.app.auth.getSession.reset()
  }
}
