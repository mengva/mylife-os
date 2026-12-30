import { VersionsPage } from "@/features/music/versions"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/versions")

export default function Page() {
  return <VersionsPage />
}
