import { GalleryPage } from "@/features/gallery/items"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/gallery")

export default function Page() {
  return <GalleryPage />
}
