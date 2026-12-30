/* eslint-disable react-hooks/set-state-in-effect */
"use client"

import { usePathname } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { PlayerBar } from "@/features/music/player"
import { useSidebarStore } from "@/lib/layout/sidebar-store"
import { UserRoleDto } from "@/types/common.types"
import { AppSidebar } from "./app-sidebar"
import { AppTopbar } from "./app-topbar"
import { MobileMenu } from "./mobile-menu"
import { SkipLink } from "./skip-link"

type AppShellProps = {
  children: React.ReactNode
  userRole: UserRoleDto
}

export function AppShell({ children, userRole }: AppShellProps) {
  const pathname = usePathname()
  const sidebarCollapsed = useSidebarStore((state) => state.collapsed)
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed)
  const expandSidebar = useSidebarStore((state) => state.expand)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLElement>(null)

  // Close the mobile sidebar whenever the route changes
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname])

  const closeMobileSidebar = useCallback(() => setMobileSidebarOpen(false), [])

  const sidebarProps = {
    collapsed: sidebarCollapsed,
    onToggleCollapsed: toggleCollapsed,
    onExpand: expandSidebar,
    onNavigate: closeMobileSidebar,
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div inert={mobileSidebarOpen} className="contents">
        <SkipLink target={contentRef} />
      </div>

      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 md:flex print:hidden!">
        <AppSidebar {...sidebarProps} />
      </div>

      {mobileSidebarOpen && (
        <MobileMenu onClose={closeMobileSidebar} openedBy={menuButtonRef}>
          <AppSidebar {...sidebarProps} />
        </MobileMenu>
      )}

      <div inert={mobileSidebarOpen} className="flex min-w-0 flex-1 flex-col">
        <div className="contents print:hidden!">
          <AppTopbar
            userRole={userRole}
            menuButtonRef={menuButtonRef}
            onOpenSidebar={() => setMobileSidebarOpen(true)}
          />
        </div>

        {/* It takes the focus from the skip link; it is no control, so it shows no ring. */}
        <main id="content" ref={contentRef} tabIndex={-1} className="mx-auto w-full flex-1 scroll-mt-20 p-4 outline-none print:p-0">
          {children}
        </main>
        <PlayerBar />
      </div>
    </div>
  )
}
