"use client"
import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light' | 'system'

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

interface ThemeProviderState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const initialState: ThemeProviderState = {
  theme: 'system',
  setTheme: () => null,
}

const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'ui-theme',
  ...props
}: ThemeProviderProps) {
  // Use a consistent initial theme that works for both SSR and client
// On the server, localStorage is unavailable so we always use defaultTheme
// On the client, we read from localStorage after the first render to avoid hydration mismatch
const getInitialTheme = (): Theme => {
  // Skip localStorage on server (no window) to prevent hydration mismatch
  if (typeof window === "undefined") {
    return defaultTheme;
  }
  try {
    const storedTheme = localStorage.getItem(storageKey);
    return storedTheme === "light" || storedTheme === "dark" || storedTheme === "system"
      ? storedTheme
      : defaultTheme;
  } catch {
    return defaultTheme;
  }
};

const [theme, _setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    const root = window.document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = (theme: Theme) => {
      root.classList.remove('light', 'dark')
      const systemTheme = mediaQuery.matches ? 'dark' : 'light'
      const effectiveTheme = theme === 'system' ? systemTheme : theme
      root.classList.add(effectiveTheme)
      const themeColor = getComputedStyle(root).getPropertyValue('--bg').trim()
      const metaThemeColor = document.querySelector('meta[name="theme-color"]')
      if (themeColor && metaThemeColor) {
        metaThemeColor.setAttribute('content', themeColor)
      }
    }

    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system')
      }
    }

    applyTheme(theme)

    mediaQuery.addEventListener('change', handleChange)

    return () => { mediaQuery.removeEventListener('change', handleChange); }
  }, [theme])

  const setTheme = (theme: Theme) => {
    try {
      localStorage.setItem(storageKey, theme)
    } catch {
      // Theme still applies for the current session when storage is unavailable.
    }
    _setTheme(theme)
  }

  const value = {
    theme,
    setTheme,
  }

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)

  if (context === undefined)
  { throw new Error('useTheme must be used within a ThemeProvider') }

  return context
}
