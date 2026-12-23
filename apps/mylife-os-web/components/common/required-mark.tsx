"use client"

import { useT } from "next-i18next/client"

/**
 * Red "*" shown next to the label of a required field.
 * Screen readers hear the translated word "required" instead of the star.
 */
export function RequiredMark() {
  const { t } = useT("translation")
  return (
    <>
      <span aria-hidden="true" className="ms-0.5 text-destructive">
        *
      </span>
      <span className="sr-only"> ({t("required")})</span>
    </>
  )
}
