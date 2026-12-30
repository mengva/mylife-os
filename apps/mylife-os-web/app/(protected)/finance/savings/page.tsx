import { SavingsPage } from "@/features/finance/savings"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/savings")

export default function Page() {
  return <SavingsPage />
}
