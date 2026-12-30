import { FriendsPage } from "@/features/chat/friends"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/chat/friends")

export default function Page() {
  return <FriendsPage />
}
