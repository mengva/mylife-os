import { DebtsPage } from "@/features/finance/debts"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/debts")

export default function Page() {
  return <DebtsPage />
}
