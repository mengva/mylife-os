import { TrashPage } from "@/features/settings/trash"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings/trash")

export default function Page() {
  return <TrashPage />
}
