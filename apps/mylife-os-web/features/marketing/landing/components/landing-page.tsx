import enLanding from "@/locales/en/marketing/landing.json"
import loLanding from "@/locales/lo/marketing/landing.json"
import thLanding from "@/locales/th/marketing/landing.json"
import zhLanding from "@/locales/zh/marketing/landing.json"
import type { Locale } from "@workspace/shared/locale/common"
import { GreetingPopup } from "@/features/dashboard/greetings"
import { JsonLd, buildSiteJsonLd } from "@/lib/seo/json-ld"
import { getRequestLocale } from "@/lib/seo/metadata"
import LandingContent from "./landing-content"

const LANDING_TEXT: Record<Locale, typeof enLanding> = {
  en: enLanding,
  lo: loLanding,
  th: thLanding,
  zh: zhLanding,
}

/**
 * Server part of the landing page: structured data (WebSite, Organization, WebApplication,
 * FAQPage) in the language of the request, then the page itself.
 */
export default async function LandingPage() {
  const locale = await getRequestLocale()

  return (
    <>
      <JsonLd data={buildSiteJsonLd(locale, LANDING_TEXT[locale].faq.items)} />
      <LandingContent />
      <GreetingPopup />
    </>
  )
}
