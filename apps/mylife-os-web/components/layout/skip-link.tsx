"use client"

import type { RefObject } from "react"
import { useT } from "next-i18next/client"

/** The first thing Tab reaches: it leads past the menu. Nobody sees it before it has the focus. */
export function SkipLink({ target }: { target: RefObject<HTMLElement | null> }) {
  const { t } = useT("layout/topbar")
  return (
    <a
      href="#content"
      onClick={(event) => {
        // Only the focus moves: the address stays the one of the page.
        event.preventDefault()
        target.current?.focus()
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background focus:outline-none print:hidden"
    >
      {t("topbar.skipToContent")}
    </a>
  )
}
