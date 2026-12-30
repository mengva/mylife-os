import { RecurringPage } from "@/features/finance/recurring"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/recurring")

export default function Page() {
  return <RecurringPage />
}
