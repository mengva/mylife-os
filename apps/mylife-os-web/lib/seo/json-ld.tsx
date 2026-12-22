/* eslint-disable no-unused-vars */
import type { Locale } from "@/server/packages/locale/common"
import { SEO_TEXT, SITE_NAME, absoluteUrl } from "./site"

type JsonLdValue = Record<string, unknown>

/**
 * Renders schema.org structured data. `<` is escaped so text from translations can
 * never close the <script> tag early.
 */
export function JsonLd({ data }: { data: JsonLdValue }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  )
}

type FaqItem = { question: string; answer: string }

/**
 * WebSite + Organization + WebApplication (+ FAQPage): tells search engines and AI
 * agents what the site is, who runs it and what the app does.
 */
export function buildSiteJsonLd(locale: Locale, faq: FaqItem[] = []): JsonLdValue {
  const text = SEO_TEXT[locale]
  const siteUrl = absoluteUrl("/")
  const organizationId = `${siteUrl}#organization`
  const websiteId = `${siteUrl}#website`

  const graph: JsonLdValue[] = [
    {
      "@type": "Organization",
      "@id": organizationId,
      name: SITE_NAME,
      url: siteUrl,
      logo: absoluteUrl("/icon"),
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      name: SITE_NAME,
      url: siteUrl,
      description: text.description,
      inLanguage: ["en", "lo"],
      publisher: { "@id": organizationId },
    },
    {
      "@type": "WebApplication",
      "@id": `${siteUrl}#app`,
      name: SITE_NAME,
      url: siteUrl,
      description: text.description,
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Personal finance and productivity",
      operatingSystem: "Web browser",
      browserRequirements: "Requires JavaScript",
      inLanguage: ["en", "lo"],
      keywords: text.keywords.join(", "),
      publisher: { "@id": organizationId },
    },
  ]

  if (faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${siteUrl}#faq`,
      inLanguage: locale,
      mainEntity: faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    })
  }

  return { "@context": "https://schema.org", "@graph": graph }
}
