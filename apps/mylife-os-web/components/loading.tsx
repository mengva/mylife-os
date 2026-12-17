/* eslint-disable no-unused-vars */
"use client"

import { MyLifeOsLogo } from "./my-life-os-logo"

type LoadingProps = {
  /** Accessible label, pass a translated string if you need one */
  label?: string
}

/**
 * Full-screen loading screen.
 * Every color comes from the palette variables (--p-*), so it follows the
 * selected palette and light/dark theme automatically. The global
 * `transition-property` rule in globals.css makes the color change animate.
 */
export function Loading({ label = "Loading" }: LoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background text-foreground"
    >
      <style>{`
        @keyframes loading-slide {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
        @keyframes loading-pulse {
          0%   { box-shadow: 0 0 0 0 color-mix(in srgb, var(--p-brand) 45%, transparent); }
          70%  { box-shadow: 0 0 0 16px color-mix(in srgb, var(--p-brand) 0%, transparent); }
          100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--p-brand) 0%, transparent); }
        }
        @keyframes loading-wave {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        .loading-bar   { animation: loading-slide 1.4s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        .loading-logo  { animation: loading-pulse 1.8s ease-out infinite; }
        .loading-wave-1 { animation: loading-wave 14s linear infinite; }
        .loading-wave-2 { animation: loading-wave 10s linear infinite; }
        .loading-wave-3 { animation: loading-wave 7s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .loading-bar,
          .loading-logo,
          .loading-wave-1,
          .loading-wave-2,
          .loading-wave-3 { animation: none; }
          .loading-bar { transform: translateX(100%); }
        }
      `}</style>

      {/* Animated waves, same palette tokens as the sidebar */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] min-h-[120px] opacity-80"
        aria-hidden="true"
      >
        {(
          [
            { cls: "loading-wave-1", color: "var(--p-w1)", top: "0%" },
            { cls: "loading-wave-2", color: "var(--p-w2)", top: "22%" },
            { cls: "loading-wave-3", color: "var(--p-w3)", top: "44%" },
          ] as const
        ).map(({ cls, color, top }) => (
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

      {/* Container */}
      {/* <div className="relative z-10 flex w-[min(90vw,1200px)] flex-col items-center gap-6 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] px-8 py-10 text-[var(--p-ink)] shadow-[0_12px_32px_color-mix(in_srgb,var(--p-ink)_14%,transparent)]"> */}
      {/* <MyLifeOsLogo width={80} height={80} />

        <span className="font-display text-xl font-bold tracking-tight">
          MyLife OS
        </span> */}

      {/* Indeterminate progress bar */}
      <div
        role="progressbar"
        aria-label={label}
        className="relative h-3 w-[min(90vw,1200px)] overflow-hidden rounded-full bg-[var(--p-soft)]"
      >
        <span className="loading-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-[var(--p-brand)]" />
      </div>

      {/* <span className="sr-only">{label}</span> */}
      {/* </div> */}
    </div>
  )
}