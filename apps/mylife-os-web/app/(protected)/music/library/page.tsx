import { LibraryPage } from "@/features/music/library"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/library")

export default function Page() {
  return <LibraryPage />
}
