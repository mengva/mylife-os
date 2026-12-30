import { LearningPage } from "@/features/personal-growth/learning"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/personal-growth/learning")

export default function Page() {
  return <LearningPage />
}
