import { BudgetsPage } from "@/features/finance/budgets"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/budgets")

export default function Page() {
  return <BudgetsPage />
}
