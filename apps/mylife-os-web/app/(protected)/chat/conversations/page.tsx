import { ConversationsPage } from "@/features/chat/conversations"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/chat/conversations")

export default function Page() {
  return <ConversationsPage />
}
