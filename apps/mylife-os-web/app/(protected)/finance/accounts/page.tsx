import { AccountsPage } from "@/features/finance/accounts"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/accounts")

export default function Page() {
  return <AccountsPage />
}
