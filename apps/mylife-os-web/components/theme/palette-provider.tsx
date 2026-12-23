"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { applyPalette, DEFAULT_PALETTE, readSavedPalette, type PaletteId } from "@/theme/palettes";
import { useTheme } from "./theme-provider";

type PaletteContextValue = { palette: PaletteId; setPalette: (palette: PaletteId) => void };
const PaletteContext = createContext<PaletteContextValue | undefined>(undefined);

// The saved palette (cookie, then localStorage) as an external store. The server renders with
// initialPalette; on hydration React switches to the saved one without a mismatch.
const paletteListeners = new Set<() => void>();
// Chosen in this tab but not saved (storage blocked): kept for this session.
let unsavedPalette: PaletteId | null = null;

function subscribePalette(listener: () => void) {
  paletteListeners.add(listener);
  return () => {
    paletteListeners.delete(listener);
  };
}

function getPaletteSnapshot(): PaletteId {
  return unsavedPalette ?? readSavedPalette();
}

function savePalette(nextPalette: PaletteId) {
  try {
    window.localStorage.setItem("palette", nextPalette);
    document.cookie = `palette=${nextPalette};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`;
    unsavedPalette = null;
  } catch {
    /* Keep the palette for this session. */
    unsavedPalette = nextPalette;
  }
  paletteListeners.forEach((listener) => listener());
}

export function PaletteProvider({
  children,
  initialPalette = DEFAULT_PALETTE,
}: {
  children: ReactNode;
  initialPalette?: PaletteId;
}) {
  const { theme } = useTheme();
  const palette = useSyncExternalStore(subscribePalette, getPaletteSnapshot, () => initialPalette);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyPalette(palette, theme === "dark" || (theme === "system" && media.matches));
    apply();
    if (theme === "system") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [palette, theme]);

  return <PaletteContext.Provider value={{ palette, setPalette: savePalette }}>{children}</PaletteContext.Provider>;
}

export function usePalette(): PaletteContextValue {
  const context = useContext(PaletteContext);
  if (!context) throw new Error("usePalette must be used within a PaletteProvider");
  return context;
}