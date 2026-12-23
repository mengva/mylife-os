/* eslint-disable react-hooks/set-state-in-effect */
"use client"

import {
    ChevronDown,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { useT } from "next-i18next/client"
import { resources as allResources } from "@/config/navigation"
import { useCan } from "@/lib/auth/use-can"
import { MyLifeOsLogo } from "../common/my-life-os-logo"

type AppSidebarProps = {
    collapsed: boolean
    onToggleCollapsed: () => void
    /** Called when a group is clicked while the sidebar is collapsed */
    onExpand: () => void
    /** Called after a link is clicked (used to close the mobile sidebar) */
    onNavigate?: () => void
}

function isActivePath(pathname: string, href: string) {
    return pathname === href || pathname.startsWith(`${href}/`)
}

export function AppSidebar({
    collapsed,
    onToggleCollapsed,
    onExpand,
    onNavigate,
}: AppSidebarProps) {
    const pathname = usePathname()
    const { t: tSidebar } = useT("layout/sidebar")
    const [openGroup, setOpenGroup] = useState<string | null>("/daily-life")
    const can = useCan()

    // Hide links the user's role has no permission for
    const resources = useMemo(
        () =>
            allResources
                .filter((item) => !item.permission || can(item.permission))
                .map((item) =>
                    item.sub
                        ? { ...item, sub: item.sub.filter((child) => !child.permission || can(child.permission)) }
                        : item
                ),
        [can]
    )

    // Open the group that matches the current route
    useEffect(() => {
        const activeGroup = resources.find(
            (item) => item.sub && isActivePath(pathname, item.href)
        )

        if (activeGroup) {
            setOpenGroup(activeGroup.href)
        }
    }, [pathname, resources])

    const toggleGroup = (href: string) => {
        setOpenGroup((current) => (current === href ? null : href))
    }

    return (
        <aside
            aria-label={tSidebar("nav.mainNavigation")}
            className={`relative flex h-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground transition-[width] duration-200 ${collapsed ? "w-67 md:w-18" : "w-67"
                }`}
        >
            <div className="relative z-10 flex items-center gap-2.5 px-5.5 pb-3.5 pt-5">
                <MyLifeOsLogo />
                <span
                    className={`font-display truncate text-xl font-bold tracking-tight text-white ${collapsed ? "md:hidden" : ""
                        }`}
                >
                    MyLife OS
                </span>
            </div>

            <div className="relative z-10 flex-1 space-y-2 overflow-y-auto px-4 py-2.5">
                {resources.map(({ title, href, icon, sub }) => {
                    const label = tSidebar(title)
                    const hasChildren = Boolean(sub && sub.length > 0)
                    const active = isActivePath(pathname, href)
                    const expanded = hasChildren && openGroup === href

                    return (
                        <div key={href} className="space-y-2">
                            {hasChildren ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (collapsed) {
                                            onExpand()
                                            setOpenGroup(href)
                                            return
                                        }
                                        toggleGroup(href)
                                    }}
                                    aria-expanded={expanded}
                                    title={collapsed ? label : undefined}
                                    className={`flex w-full text-white items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${expanded
                                        ? "bg-white/8 font-medium text-white"
                                        : active
                                            ? "bg-primary font-semibold text-primary-foreground"
                                            : "hover:bg-white/[0.07]"
                                        }`}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <span
                                            className="shrink-0 [&>svg]:size-4.5"
                                            aria-hidden="true"
                                        >
                                            {icon}
                                        </span>
                                        <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                                            {label}
                                        </span>
                                    </span>
                                    {!collapsed &&
                                        (expanded ? (
                                            <ChevronDown
                                                className="size-4 shrink-0 opacity-80"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <ChevronRight
                                                className="size-4 shrink-0 opacity-70"
                                                aria-hidden="true"
                                            />
                                        ))}
                                </button>
                            ) : (
                                <Link
                                    href={href}
                                    onClick={onNavigate}
                                    aria-current={active ? "page" : undefined}
                                    title={collapsed ? label : undefined}
                                    className={`flex text-white items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${active
                                        ? "bg-primary font-semibold text-primary-foreground"
                                        : "hover:bg-white/[0.07]"
                                        }`}
                                >
                                    <span className="shrink-0 [&>svg]:size-4.5" aria-hidden="true">
                                        {icon}
                                    </span>
                                    <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                                        {label}
                                    </span>
                                </Link>
                            )}

                            {hasChildren && expanded && !collapsed && (
                                <ul className="mb-2 ml-5.5 mt-1 space-y-1 border-l border-white/15 pl-3">
                                    {sub!.map(
                                        ({ title: childTitle, href: childHref, icon: childIcon }) => {
                                            const childLabel = tSidebar(childTitle)
                                            const childActive = isActivePath(pathname, childHref)
                                            return (
                                                <li key={childHref}>
                                                    <Link
                                                        href={childHref}
                                                        onClick={onNavigate}
                                                        aria-current={childActive ? "page" : undefined}
                                                        className={`text-white flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors ${childActive
                                                            ? "bg-primary font-semibold text-primary-foreground"
                                                            : "text-sidebar-foreground/90 hover:bg-white/[0.07] hover:text-white"
                                                            }`}
                                                    >
                                                        <span
                                                            className="shrink-0 [&>svg]:size-4"
                                                            aria-hidden="true"
                                                        >
                                                            {childIcon}
                                                        </span>
                                                        <span className="truncate">{childLabel}</span>
                                                    </Link>
                                                </li>
                                            )
                                        }
                                    )}
                                </ul>
                            )}
                        </div>
                    )
                })}
            </div>

            <svg
                className="pointer-events-none absolute inset-x-0 bottom-0 h-30 w-full opacity-80"
                viewBox="0 0 270 120"
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                <path d="M0 45 C45 15 90 75 135 45 S225 15 270 45 V120 H0Z" fill="var(--p-w1)" />
                <path d="M0 70 C50 45 95 95 140 70 S230 45 270 73 V120 H0Z" fill="var(--p-w2)" />
                <path d="M0 95 C50 75 100 115 150 95 S235 77 270 97 V120 H0Z" fill="var(--p-w3)" opacity="0.8" />
            </svg>

            <div className="relative z-10 p-3">
                <button
                    type="button"
                    onClick={onToggleCollapsed}
                    className="flex w-full items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/15"
                    aria-label={collapsed ? tSidebar("nav.expand") : tSidebar("nav.collapse")}
                >
                    {collapsed ? (
                        <ChevronsRight className="size-4 shrink-0" aria-hidden="true" />
                    ) : (
                        <ChevronsLeft className="size-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className={collapsed ? "md:hidden" : ""}>
                        {collapsed ? tSidebar("nav.expand") : tSidebar("nav.collapse")}
                    </span>
                </button>
            </div>
        </aside>
    )
}
