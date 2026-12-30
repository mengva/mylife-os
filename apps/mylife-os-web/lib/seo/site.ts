import { publicEnv } from "@/config/env"
import enSeo from "@/locales/en/seo.json"
import loSeo from "@/locales/lo/seo.json"
import thSeo from "@/locales/th/seo.json"
import zhSeo from "@/locales/zh/seo.json"
import type { Locale } from "@workspace/shared/locale/common"

export type SeoText = typeof enSeo
export type SeoPageKey = keyof SeoText["pages"]

/** SEO text per locale (locales/<locale>/seo.json, namespace "seo"). */
export const SEO_TEXT: Record<Locale, SeoText> = { en: enSeo, lo: loSeo, th: thSeo, zh: zhSeo }

export const SITE_NAME = enSeo.siteName

/** Open Graph locale codes. */
export const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  lo: "lo_LA",
  th: "th_TH",
  zh: "zh_CN",
}

/** Indexable public pages: the sitemap and llms.txt list exactly these. */
export const PUBLIC_PAGES = [
  { path: "/", page: "home", priority: 1 },
  { path: "/login", page: "login", priority: 0.5 },
] as const satisfies ReadonlyArray<{ path: string; page: SeoPageKey; priority: number }>

const DEV_SITE_URL = "http://localhost:3000"

/**
 * Absolute site origin for canonical URLs, Open Graph, sitemap and robots.
 * Set NEXT_PUBLIC_SITE_URL to the production domain (e.g. https://mylifeos.app). When it is missing or not an
 * address, the build warns (next.config.js) and uses this computer.
 */
export const getSiteUrl = (): URL => {
  const url = URL.parse(publicEnv.siteUrl ?? "")
  return url && /^https?:$/.test(url.protocol) ? url : new URL(DEV_SITE_URL)
}

/** Absolute URL for a path on this site. */
export const absoluteUrl = (path = "/"): string => new URL(path, getSiteUrl()).toString()
