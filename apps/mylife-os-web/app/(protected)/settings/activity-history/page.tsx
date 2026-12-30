import { ActivityHistoryPage } from "@/features/settings/activity-history"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings/activity-history")

export default function Page() {
  return <ActivityHistoryPage />
}
