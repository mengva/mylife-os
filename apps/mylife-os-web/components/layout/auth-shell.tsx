"use client"

import { useEffect, type ReactNode } from "react"
import Link from "next/link"
import { useT } from "next-i18next/client"
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo"
import { AppearanceControls } from "@/components/theme/appearance-controls"

type AuthShellProps = {
  /** Already translated by the feature that renders the shell. */
  documentTitle: string
  tagline: string
  intro: string
  children: ReactNode
}

/**
 * Two-panel layout used by every guest auth page: brand panel with palette waves +
 * form panel with the palette / theme / language controls. Stacks on phones.
 * Uses the `.login-shell` styles.
 */
export function AuthShell({ documentTitle, tagline, intro, children }: AuthShellProps) {
  const { t } = useT("translation")

  useEffect(() => {
    document.title = documentTitle
  }, [documentTitle])

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <Link href="/" className="brand-logo" aria-label={t("homeLink")}>
          <MyLifeOsLogo width={40} height={40} />
          <span>MyLife OS</span>
        </Link>

        <div className="brand-copy">
          <h1>{tagline}</h1>
          <p>{intro}</p>
        </div>

        <svg
          className="brand-waves"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 90 C100 40 200 140 300 90 S500 40 600 90 V200 H0Z"
            fill="var(--p-w1)"
          />
          <path
            d="M0 120 C120 80 220 170 320 120 S520 80 600 125 V200 H0Z"
            fill="var(--p-w2)"
          />
          <path
            d="M0 155 C110 125 230 190 340 150 S530 125 600 160 V200 H0Z"
            fill="var(--p-w3)"
          />
        </svg>
      </section>

      <section className="form-panel">
        <div className="login-topbar">
          <AppearanceControls />
        </div>

        <div className="form-center">
          <div className="login-form-container">{children}</div>
        </div>
      </section>
    </main>
  )
}
