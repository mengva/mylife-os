"use client"

import { Toaster } from "react-hot-toast"

const SURFACE = "var(--p-surface)"
/** Icon color, and the mark inside it. */
const icon = (color: string) => ({ iconTheme: { primary: color, secondary: SURFACE } })

/**
 * Every toast of the app, in the colors of the active palette.
 *
 * Rendered next to #web, not inside it: an open dialog covers all of #web, so toasts in there
 * could not be read or clicked. `data-app-toaster` tells confirm-dialog that a press on a toast
 * is not a press outside it. A dialog hides the rest of the page from screen readers except
 * elements with `aria-live`; "off" keeps the box itself silent, each toast announces itself.
 */
export function AppToaster() {
  return (
    <div data-app-toaster aria-live="off">
      <Toaster
        position="bottom-right"
        // Above the music player, whose buttons are in the same corner.
        containerStyle={{ bottom: "calc(16px + var(--player-height, 0px))" }}
        toastOptions={{
          style: { background: SURFACE, color: "var(--p-ink)", border: "1px solid var(--p-line)" },
          success: icon("var(--p-income)"),
          error: icon("var(--p-expense)"),
          loading: { iconTheme: { primary: "var(--p-brand)", secondary: "var(--p-line)" } },
        }}
      />
    </div>
  )
}
