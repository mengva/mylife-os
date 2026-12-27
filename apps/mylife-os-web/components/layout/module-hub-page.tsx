"use client"

import type { Route } from "next"
import Link from "next/link"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { resources } from "@/config/navigation"
import { useCan } from "@/lib/auth/use-can"

const MANY_PAGES = 6

/** The page of a menu group (`/finance`, `/music`, ...): a card for each page of that group in the menu. */
export function ModuleHubPage({ href }: { href: Route }) {
  const { t } = useT("layout/sidebar")
  const can = useCan()
  const group = resources.find((item) => item.href === href)
  if (!group) return null
  const pages = (group.sub ?? []).filter(({ permission }) => !permission || can(permission))

  return (
    <div className="p-4">
      <h1 className="mb-6 text-2xl font-semibold">{t(group.title)}</h1>
      <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", pages.length > MANY_PAGES ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
        {pages.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            className="rounded-lg border border-border bg-surface p-4 transition-colors hover:bg-brand-soft"
          >
            <span className="mb-2 block [&>svg]:size-6" aria-hidden="true">
              {page.icon}
            </span>
            <span>{t(page.title)}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
