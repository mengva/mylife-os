import { HabitsPage } from "@/features/personal-growth/habits"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/personal-growth/habits")

export default function Page() {
  return <HabitsPage />
}
