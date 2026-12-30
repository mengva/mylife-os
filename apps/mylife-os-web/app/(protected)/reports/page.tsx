import { ReportsPage } from "@/features/reports/overview"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/reports")

export default function Page() {
  return <ReportsPage />
}
