import { TransactionsPage } from "@/features/finance/transactions"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/transactions")

export default function Page() {
  return <TransactionsPage />
}
