import { DashboardPage } from "@/features/dashboard/overview"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/dashboard")

export default function Page() {
  return <DashboardPage />
}
