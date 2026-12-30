import { HistoryPage } from "@/features/music/history"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/history")

export default function Page() {
  return <HistoryPage />
}
