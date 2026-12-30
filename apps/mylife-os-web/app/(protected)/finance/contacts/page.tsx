import { ContactsPage } from "@/features/finance/contacts"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/finance/contacts")

export default function Page() {
  return <ContactsPage />
}
