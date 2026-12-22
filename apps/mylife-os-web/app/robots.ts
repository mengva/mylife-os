/* eslint-disable no-unused-vars */
import type { MetadataRoute } from "next"
import { PROTECTED_ROUTE_PREFIXES } from "@/config/constants"
import { absoluteUrl, getSiteUrl } from "@/lib/seo/site"

/**
 * Private areas: signed-in workspace, API and tRPC endpoints. A robots.txt rule is a
 * prefix, so "/finance" also covers "/finance/accounts".
 */
const PRIVATE_PATHS = [...PROTECTED_ROUTE_PREFIXES, "/api/", "/trpc/"]

/**
 * AI search and AI assistant crawlers, allowed explicitly (decision: allow all of them).
 * A crawler that matches its own group ignores the "*" group, so the private paths are
 * repeated here.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "DuckAssistBot",
  "MistralAI-User",
  "cohere-ai",
  "CCBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: ["/", "/llms.txt"], disallow: PRIVATE_PATHS },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: getSiteUrl().origin,
  }
}
