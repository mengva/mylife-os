"use client"

import trpc from "@/lib/trpc/client"
import { todayDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { findGreeting } from "../greetings.utils"
import { useClock } from "./use-clock"
import { useClosedGreetings } from "./use-closed-greetings"

/** The holiday or birthday greeting to show now, with the user's first name ("" when unknown). */
export function useGreeting() {
  const locale = useAppLocale()
  // Changes at midnight while the page stays open (New Year's Eve).
  const today = useClock(() => todayDateOnly())
  const { data, isLoading } = trpc.app.settings.profile.get.useQuery()
  const profile = data?.profile
  const { closedIds, close } = useClosedGreetings(profile?.id ?? "")

  const name = (locale === "en" && profile?.englishFirstName) || profile?.firstName || ""
  // Wait for the profile, so a holiday is not replaced by a birthday a moment later. Without a
  // profile (request failed) holidays are still shown.
  const greeting = isLoading ? null : findGreeting(today, profile?.dateOfBirth ?? null, closedIds)

  return { greeting, name, close }
}
