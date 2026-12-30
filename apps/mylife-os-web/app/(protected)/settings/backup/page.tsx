import { BackupPage } from "@/features/settings/backup"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings/backup")

export default function Page() {
  return <BackupPage />
}
