import { PreferencesPage } from "@/features/settings/preferences"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings/preferences")

export default function Page() {
  return <PreferencesPage />
}
