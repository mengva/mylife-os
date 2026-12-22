import { ImageResponse } from "next/og"
import enSeo from "@/locales/en/seo.json"
import { BRAND_COLORS, LogoMark } from "@/lib/seo/brand-image"

// One shared image for all pages and both languages. The built-in font has no Lao
// glyphs, so the image text is English.
export const alt = `${enSeo.siteName} – ${enSeo.tagline}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  const c = BRAND_COLORS

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: c.bg,
          color: c.ink,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <LogoMark size={96} />
          <div style={{ fontSize: 48, fontWeight: 700 }}>{enSeo.siteName}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "900px" }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{enSeo.tagline}</div>
          <div style={{ fontSize: 32, color: c.muted, lineHeight: 1.35 }}>
            {enSeo.imageSubtitle}
          </div>
        </div>

        <svg
          width="1200"
          height="200"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          style={{ position: "absolute", left: 0, bottom: 0 }}
        >
          <path d="M0 150 C100 120 200 175 300 150 S500 120 600 150 V200 H0Z" fill={c.w1} />
          <path d="M0 170 C120 150 220 195 320 170 S520 150 600 172 V200 H0Z" fill={c.w2} />
          <path d="M0 188 C110 175 230 200 340 186 S530 175 600 190 V200 H0Z" fill={c.w3} />
        </svg>
      </div>
    ),
    size
  )
}
