/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import { ResetPasswordPage } from "@/features/auth/reset-password"

// Step of a flow (or a stub): no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("resetPassword", { path: "/reset-password", index: false })
}

export default function Page() {
  return <ResetPasswordPage />
}
