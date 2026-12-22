/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { cookies } from "next/headers"
import type { Locale } from "@/server/packages/locale/common"
import {
  LOCALE_COOKIE,
  OG_LOCALES,
  SEO_TEXT,
  SITE_NAME,
  getSiteUrl,
  type SeoPageKey,
} from "./site"

/** The UI language of this request (same cookie the root layout and proxy.ts use). */
export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies()
  return cookieStore.get(LOCALE_COOKIE)?.value === "lo" ? "lo" : "en"
}

const otherLocale = (locale: Locale): Locale => (locale === "lo" ? "en" : "lo")

/**
 * Open Graph fields shared by every page. A page's `openGraph` replaces the parent's
 * object instead of merging with it, so every page must spread this.
 */
const baseOpenGraph = (locale: Locale) => ({
  type: "website" as const,
  siteName: SITE_NAME,
  locale: OG_LOCALES[locale],
  alternateLocale: [OG_LOCALES[otherLocale(locale)]],
})

/** Site-wide defaults, used by app/layout.tsx. */
export async function createRootMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale()
  const text = SEO_TEXT[locale]
  const home = text.pages.home

  return {
    metadataBase: getSiteUrl(),
    title: {
      default: home.title,
      template: `%s · ${SITE_NAME}`,
    },
    description: text.description,
    applicationName: SITE_NAME,
    keywords: text.keywords,
    category: "productivity",
    creator: SITE_NAME,
    publisher: SITE_NAME,
    formatDetection: { telephone: false, email: false, address: false },
    openGraph: {
      ...baseOpenGraph(locale),
      title: home.title,
      description: text.description,
      url: "/",
    },
    twitter: {
      card: "summary_large_image",
      title: home.title,
      description: text.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  }
}

type PageMetadataOptions = {
  /** Canonical path of the page, e.g. "/login". */
  path: string
  /** false = keep out of search results (private or step-by-step pages). */
  index?: boolean
  /** true = the title already contains the site name (skip the "· myLife OS" template). */
  absoluteTitle?: boolean
}

/** Title, description, canonical, Open Graph and robots for one page. */
export async function createPageMetadata(
  page: SeoPageKey,
  { path, index = true, absoluteTitle = false }: PageMetadataOptions
): Promise<Metadata> {
  const locale = await getRequestLocale()
  const { title, description } = SEO_TEXT[locale].pages[page]
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...baseOpenGraph(locale),
      title: fullTitle,
      description,
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
    ...(index ? {} : { robots: { index: false, follow: false } }),
  }
}
