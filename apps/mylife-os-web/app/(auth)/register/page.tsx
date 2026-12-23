/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import { RegisterPage } from "@/features/auth/register"

// Step of a flow: no value in search results.
export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("register", { path: "/register", index: false })
}

export default function Page() {
  return <RegisterPage />
}
