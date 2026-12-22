/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import { LoginEmailCodePage } from "@/features/auth/login-email-code"

// Step of a flow (or a stub): no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("loginEmailCode", { path: "/login-email-code", index: false })
}

export default function Page() {
  return <LoginEmailCodePage />
}
