/* eslint-disable no-unused-vars */
import type { MetadataRoute } from "next"
import { PUBLIC_PAGES, absoluteUrl } from "@/lib/seo/site"

/**
 * Public, indexable pages only. The workspace is private, and the other auth steps
 * (OTP, reset password, register stub) are noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map(({ path, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency: "monthly",
    priority,
  }))
}
