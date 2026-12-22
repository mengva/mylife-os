/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import { LandingPage } from "@/features/marketing/landing"
import { createPageMetadata } from "@/lib/seo/metadata"

export function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("home", { path: "/", absoluteTitle: true })
}

export default function Page() {
  return <LandingPage />
}
