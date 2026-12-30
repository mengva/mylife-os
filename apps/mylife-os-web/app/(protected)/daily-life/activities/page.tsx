import { ActivitiesPage } from "@/features/daily-life/activities"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/daily-life/activities")

export default function Page() {
  return <ActivitiesPage />
}
