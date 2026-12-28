import { create } from "zustand"
import { persist } from "zustand/middleware"

interface SidebarState {
  collapsed: boolean
  toggleCollapsed: () => void
  expand: () => void
}

/**
 * The desktop sidebar, open or collapsed. Saved in this browser (localStorage), like the palette:
 * it belongs to the screen and not to the person, so it stays when someone else signs in.
 */
export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
      expand: () => set({ collapsed: false }),
    }),
    {
      name: "sidebar",
      partialize: ({ collapsed }) => ({ collapsed }),
      // Anything can be in the browser's storage: only a real `true` collapses it.
      merge: (saved, state) => ({
        ...state,
        collapsed: (saved as Partial<SidebarState> | null | undefined)?.collapsed === true,
      }),
    }
  )
)
