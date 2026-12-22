import { DEFAULT_PALETTE, PALETTES } from "@/theme/palettes"

/**
 * Colors for generated images (favicon, Open Graph). A PNG cannot follow the user's
 * palette at runtime, so it uses the default palette from theme/palettes.ts instead
 * of hard-coded colors: changing DEFAULT_PALETTE updates the images too.
 */
export const BRAND_COLORS = PALETTES[DEFAULT_PALETTE].light

/** The myLife OS mark (same shapes as components/common/my-life-os-logo.tsx), for next/og. */
export function LogoMark({ size, rounded = true }: { size: number; rounded?: boolean }) {
  const c = BRAND_COLORS
  return (
    <svg width={size} height={size} viewBox="0 0 96 96">
      <defs>
        <clipPath id="mark">
          <rect width="96" height="96" rx={rounded ? 26 : 0} />
        </clipPath>
      </defs>
      <g clipPath="url(#mark)">
        <rect width="96" height="96" fill={c.w2} />
        <circle cx="66" cy="31" r="9" fill={c.sun} />
        <path d="M0 58 C16 46 32 70 48 58 S80 46 96 58 V96 H0Z" fill={c.w1} />
        <path d="M0 72 C16 60 32 84 48 72 S80 60 96 72 V96 H0Z" fill={c.deep} />
        <path d="M0 85 C16 75 32 95 48 85 S80 75 96 85 V96 H0Z" fill={c.w3} />
      </g>
    </svg>
  )
}
