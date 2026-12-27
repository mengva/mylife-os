import type { useT } from "next-i18next/client"

/** The texts used in every feature: `useT("translation").t`. */
type CommonTranslate = ReturnType<typeof useT<"translation">>["t"]

/** 200 -> "3h 20m", 45 -> "45m", in the user's language. */
export function formatMinutes(total: number, t: CommonTranslate): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return hours > 0 ? t("duration.hoursMinutes", { hours, minutes }) : t("duration.minutes", { minutes })
}
