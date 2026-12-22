/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import { LoginOtpPage } from "@/features/auth/login-otp"

// Step of a flow (or a stub): no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("loginOtp", { path: "/login-otp", index: false })
}

export default function Page() {
  return <LoginOtpPage />
}
