"use client"

import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import { useT } from "next-i18next/client"

interface Props {
  onClose: () => void
  /** The button that opened the menu: it has the focus again when the menu is gone. */
  openedBy: RefObject<HTMLButtonElement | null>
  children: ReactNode
}

/** From this width on the menu is always beside the page (`md`). */
const WIDE_SCREEN = "(min-width: 768px)"

/**
 * The menu over the page on a phone. Render it only while it is open, and make the rest of the page `inert`
 * for that time, so that the keyboard and a screen reader stay in the menu.
 */
export function MobileMenu({ onClose, openedBy, children }: Props) {
  const { t } = useT("layout/sidebar")
  const { t: tTopbar } = useT("layout/topbar")
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = openedBy.current
    menuRef.current?.focus()
    return () => opener?.focus()
  }, [openedBy])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    // A phone that is turned: the menu is hidden there, but the page would stay inert.
    const wideScreen = window.matchMedia(WIDE_SCREEN)
    const onWidth = () => {
      if (wideScreen.matches) onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    wideScreen.addEventListener("change", onWidth)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      wideScreen.removeEventListener("change", onWidth)
    }
  }, [onClose])

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("nav.mainNavigation")}
      tabIndex={-1}
      className="fixed inset-0 z-40 outline-none md:hidden"
    >
      {/* Backdrop: clicking anywhere outside the sidebar closes it */}
      <button
        type="button"
        className="absolute inset-0 z-0 bg-black/50"
        aria-label={tTopbar("topbar.closeNavigation")}
        onClick={onClose}
      />
      {/* Wrapper width matches the sidebar so it doesn't cover the backdrop */}
      <div className="relative z-10 h-full w-67 max-w-[85vw]">{children}</div>
    </div>
  )
}
