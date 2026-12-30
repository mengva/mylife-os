import { FinanceOverviewPage } from "@/features/finance/overview"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/overview")

export default function Page() {
  return <FinanceOverviewPage />
}
