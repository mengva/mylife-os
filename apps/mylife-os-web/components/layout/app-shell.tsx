/* eslint-disable react-hooks/set-state-in-effect */
"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { PlayerBar, usePlayerStore } from "@/features/music/player"
import { useSidebarStore } from "@/lib/layout/sidebar-store"
import { UserRoleDto } from "@/types/common.types"
import { AppSidebar } from "./app-sidebar"
import { AppTopbar } from "./app-topbar"

type AppShellProps = {
  children: React.ReactNode
  userRole: UserRoleDto
}

export function AppShell({ children, userRole }: AppShellProps) {
  const pathname = usePathname()
  const { t: tTopbar } = useT("layout/topbar")
  const sidebarCollapsed = useSidebarStore((state) => state.collapsed)
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed)
  const expandSidebar = useSidebarStore((state) => state.expand)
  const hasPlayer = usePlayerStore((state) => state.current !== null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  // Close the mobile sidebar whenever the route changes
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname])

  // Close the mobile sidebar with the Escape key
  useEffect(() => {
    if (!mobileSidebarOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [mobileSidebarOpen])

  const sidebarProps = {
    collapsed: sidebarCollapsed,
    onToggleCollapsed: toggleCollapsed,
    onExpand: expandSidebar,
    onNavigate: () => setMobileSidebarOpen(false),
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 md:flex print:hidden!">
        <AppSidebar {...sidebarProps} />
      </div>

      {/* Mobile sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          {/* Backdrop: clicking anywhere outside the sidebar closes it */}
          <button
            type="button"
            className="absolute inset-0 z-0 bg-black/50"
            aria-label={tTopbar("topbar.closeNavigation")}
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Wrapper width matches the sidebar so it doesn't cover the backdrop */}
          <div className="relative z-10 h-full w-67 max-w-[85vw]">
            <AppSidebar {...sidebarProps} />
          </div>
        </div>
      )}

      {/* A page as high as the screen leaves room for the player bar with `--player-height`. */}
      <div className={cn("flex min-w-0 flex-1 flex-col", hasPlayer && "[--player-height:5rem]")}>
        <div className="contents print:hidden!">
          <AppTopbar
            userRole={userRole}
            onOpenSidebar={() => setMobileSidebarOpen(true)}
          />
        </div>

        <main className="mx-auto w-full flex-1 p-4 print:p-0">{children}</main>
        <PlayerBar />
      </div>
    </div>
  )
}
