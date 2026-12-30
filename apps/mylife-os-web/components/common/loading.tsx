"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"

type LoadingProps = {
  /** What a screen reader says, already translated. Default: "Loading" in the user's language. */
  label?: string
  /**
   * Cover the whole screen (with the animated waves). Use it only where nothing
   * else is on screen yet, e.g. the session check before the app shell shows.
   * Default false: the loader fills only the box it is placed in, so the
   * sidebar, topbar and the rest of the page stay visible.
   */
  fullScreen?: boolean
  /** Extra classes for the wrapper, e.g. `min-h-[60vh]` or `py-4`. */
  className?: string
}

const LOADING_STYLES = `
  @keyframes loading-slide {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(350%); }
  }
  @keyframes loading-wave {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
  .loading-bar    { animation: loading-slide 1.4s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
  .loading-wave-1 { animation: loading-wave 14s linear infinite; }
  .loading-wave-2 { animation: loading-wave 10s linear infinite; }
  .loading-wave-3 { animation: loading-wave 7s linear infinite; }
  @media (prefers-reduced-motion: reduce) {
    .loading-bar,
    .loading-wave-1,
    .loading-wave-2,
    .loading-wave-3 { animation: none; }
    .loading-bar { transform: translateX(100%); }
  }
`

const WAVES = [
  { cls: "loading-wave-1", color: "var(--p-w1)", top: "0%" },
  { cls: "loading-wave-2", color: "var(--p-w2)", top: "22%" },
  { cls: "loading-wave-3", color: "var(--p-w3)", top: "44%" },
] as const

/**
 * Loading indicator.
 * Every color comes from the palette variables (--p-*), so it follows the
 * selected palette and light/dark theme automatically.
 *
 * Usage:
 *   {isLoading ? <Loading /> : <List />}          // only this part shows loading
 *   <Loading className="min-h-[60vh]" />          // taller area
 *   <Loading fullScreen />                        // whole screen (no other UI yet)
 */
export function Loading({ label, fullScreen = false, className }: LoadingProps) {
  const { t } = useT("translation")
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        fullScreen
          ? "fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background text-foreground"
          : "flex min-h-40 w-full items-center justify-center px-4 py-10",
        className
      )}
    >
      <style>{LOADING_STYLES}</style>

      {/* Animated waves, same palette tokens as the sidebar (full screen only) */}
      {fullScreen && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] min-h-[120px] opacity-80"
          aria-hidden="true"
        >
          {WAVES.map(({ cls, color, top }) => (
            <svg
              key={cls}
              className={`${cls} absolute left-0 h-full w-[200%]`}
              style={{ top, fill: color }}
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
            >
              <path d="M0 60 C150 20 450 100 600 60 C750 20 1050 100 1200 60 V120 H0Z" />
            </svg>
          ))}
        </div>
      )}

      {/* Indeterminate progress bar */}
      <div
        role="progressbar"
        aria-label={label ?? t("loading")}
        className={cn(
          "relative overflow-hidden rounded-full bg-[var(--p-soft)]",
          fullScreen ? "h-3 w-[min(90vw,1200px)]" : "h-2 w-full max-w-xs"
        )}
      >
        <span className="loading-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-[var(--p-brand)]" />
      </div>
    </div>
  )
}
