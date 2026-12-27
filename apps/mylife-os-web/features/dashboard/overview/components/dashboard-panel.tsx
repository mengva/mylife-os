"use client"

import type { Route } from "next"
import type { ReactNode } from "react"
import Link from "next/link"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { NS } from "../overview.constants"

/** Card used by every dashboard section. */
export function DashboardPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-[16px] bg-surface p-4 text-ink shadow-[0_1px_0_color-mix(in_srgb,var(--p-ink)_4%,transparent)]",
        className,
      )}
    >
      {children}
    </section>
  )
}

/** Section title with a "View all" link. */
export function DashboardPanelTitle({ children, href, aside }: { children: ReactNode; href: Route; aside?: ReactNode }) {
  const { t } = useT(NS)
  return (
    <h2 className="mb-4 flex items-center justify-between gap-2 text-sm font-semibold tracking-tight text-ink">
      <span className="min-w-0 truncate">{children}</span>
      <span className="flex shrink-0 items-center gap-3">
        {aside}
        <Link className="text-xs font-medium text-brand hover:underline" href={href}>
          {t("viewAll")}
        </Link>
      </span>
    </h2>
  )
}

/** Muted line shown when a section has nothing for the period. */
export function DashboardEmpty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
}
