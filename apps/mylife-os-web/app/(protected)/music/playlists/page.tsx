import { PlaylistsPage } from "@/features/music/playlists"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/playlists")

export default function Page() {
  return <PlaylistsPage />
}
