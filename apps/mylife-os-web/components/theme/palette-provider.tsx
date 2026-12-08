"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { applyPalette, DEFAULT_PALETTE, readSavedPalette, type PaletteId } from "@/theme/palettes";
import { useTheme } from "./theme-provider";

type PaletteContextValue = { palette: PaletteId; setPalette: (palette: PaletteId) => void };
const PaletteContext = createContext<PaletteContextValue | undefined>(undefined);

export function PaletteProvider({
  children,
  initialPalette = DEFAULT_PALETTE,
}: {
  children: ReactNode;
  initialPalette?: PaletteId;
}) {
  const { theme } = useTheme();
  const [palette, setPaletteState] = useState<PaletteId>(initialPalette);

  useEffect(() => {
    setPaletteState(readSavedPalette());
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyPalette(palette, theme === "dark" || (theme === "system" && media.matches));
    apply();
    if (theme === "system") {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [palette, theme]);

  const setPalette = (nextPalette: PaletteId) => {
    try {
      window.localStorage.setItem("palette", nextPalette);
      document.cookie = `palette=${nextPalette};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`;
    } catch { /* Keep the palette for this session. */ }
    setPaletteState(nextPalette);
  };

  return <PaletteContext.Provider value={{ palette, setPalette }}>{children}</PaletteContext.Provider>;
}

export function usePalette(): PaletteContextValue {
  const context = useContext(PaletteContext);
  if (!context) throw new Error("usePalette must be used within a PaletteProvider");
  return context;
}