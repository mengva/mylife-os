import { UploadPage } from "@/features/music/upload"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/upload")

export default function Page() {
  return <UploadPage />
}
