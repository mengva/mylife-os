/* eslint-disable no-unused-vars */
import type { MetadataRoute } from "next"
import enSeo from "@/locales/en/seo.json"
import { BRAND_COLORS } from "@/lib/seo/brand-image"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${enSeo.siteName} – ${enSeo.tagline}`,
    short_name: enSeo.siteName,
    description: enSeo.description,
    start_url: "/",
    display: "standalone",
    background_color: BRAND_COLORS.bg,
    theme_color: BRAND_COLORS.brand,
    categories: ["productivity", "finance", "lifestyle"],
    lang: "en",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  }
}
