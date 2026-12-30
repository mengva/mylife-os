import { GoalsPage } from "@/features/personal-growth/goals"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/personal-growth/goals")

export default function Page() {
  return <GoalsPage />
}
