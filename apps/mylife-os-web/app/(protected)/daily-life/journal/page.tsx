import { JournalPage } from "@/features/daily-life/journal"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/daily-life/journal")

export default function Page() {
  return <JournalPage />
}
