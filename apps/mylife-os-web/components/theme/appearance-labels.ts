/**
 * Where compact appearance controls (palette, theme, language) start showing their text labels.
 * Below it they are icon-only.
 *
 * - "sm":  from 640px (login and other roomy screens; the default)
 * - "2xl": from 1536px (the app topbar, which shares its row with the page title and sidebar)
 *
 * Class names are written out in full so Tailwind can find them.
 */
export type AppearanceLabelsFrom = "sm" | "2xl"

export const APPEARANCE_LABEL_CLASSES: Record<AppearanceLabelsFrom, { inline: string; block: string }> = {
  sm: { inline: "hidden sm:inline", block: "hidden sm:block" },
  "2xl": { inline: "hidden 2xl:inline", block: "hidden 2xl:block" },
}
