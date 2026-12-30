import enSeo from "@/locales/en/seo.json"
import loSeo from "@/locales/lo/seo.json"
import thSeo from "@/locales/th/seo.json"
import zhSeo from "@/locales/zh/seo.json"
import enChat from "@/locales/en/chat/conversations.json"
import enGallery from "@/locales/en/gallery/items.json"
import enLanding from "@/locales/en/marketing/landing.json"
import { PROTECTED_ROUTE_PREFIXES } from "@/config/constants"
import { PUBLIC_PAGES, absoluteUrl } from "@/lib/seo/site"

// Static: built once from the translation files, so it never drifts from the site text.
export const dynamic = "force-static"

/** /llms.txt (https://llmstxt.org): a plain-markdown summary of the site for AI agents. */
export function GET() {
  const f = enLanding.features
  const modules = [f.finance, f.dailyLife, f.personalGrowth, f.music]
    .map((m) => `- **${m.title}**: ${m.description} (${m.items.join(", ")})`)
    .concat([enGallery, enChat].map((m) => `- **${m.title}**: ${m.subtitle}`))
    .concat(`- **${f.reports.title}**: ${f.reports.description}`)
  const privateParts = PROTECTED_ROUTE_PREFIXES.map((path) => path.slice(1).replaceAll("-", " ")).join(", ")

  const pages = PUBLIC_PAGES.map(
    ({ path, page }) =>
      `- [${enSeo.pages[page].title}](${absoluteUrl(path)}): ${enSeo.pages[page].description}`
  )

  const faq = enLanding.faq.items.map((item) => `### ${item.question}\n\n${item.answer}`)

  const body = [
    `# ${enSeo.siteName}`,
    `> ${enSeo.description}`,
    `Lao (ພາສາລາວ): ${loSeo.description}`,
    `Thai (ภาษาไทย): ${thSeo.description}`,
    `Chinese (中文): ${zhSeo.description}`,
    `## Modules`,
    modules.join("\n"),
    `## Public pages`,
    pages.join("\n"),
    `## Notes for agents`,
    [
      `- The workspace (${privateParts}) is private: every page requires sign-in and is blocked in robots.txt.`,
      "- The interface is available in Lao, English, Thai and Chinese (Simplified); the language is chosen with a cookie, so every page has a single URL.",
    ].join("\n"),
    `## FAQ`,
    faq.join("\n\n"),
  ].join("\n\n")

  return new Response(`${body}\n`, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  })
}
