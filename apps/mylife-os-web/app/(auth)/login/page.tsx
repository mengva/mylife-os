/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { createPageMetadata } from "@/lib/seo/metadata"
import { LoginPage } from "@/features/auth/login"

export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("login", { path: "/login" })
}

export default function Page() {
  return <LoginPage />
}
