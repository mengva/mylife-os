import { ModuleHubPage } from "@/components/layout/module-hub-page"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/settings")

export default function Page() {
  return <ModuleHubPage href="/settings" />
}
