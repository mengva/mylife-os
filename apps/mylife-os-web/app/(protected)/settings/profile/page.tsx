import { ProfilePage } from "@/features/settings/profile"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings/profile")

export default function Page() {
  return <ProfilePage />
}
