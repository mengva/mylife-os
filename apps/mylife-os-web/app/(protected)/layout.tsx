/* eslint-disable no-unused-vars */
import type { Metadata } from "next"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { getRequestLocale } from "@/lib/seo/metadata"
import { SEO_TEXT } from "@/lib/seo/site"

// The workspace is private: never index it or follow its links.
export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = SEO_TEXT[await getRequestLocale()].pages.app
  return {
    title,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  }
}

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <DashboardLayout>{children}</DashboardLayout>
}
