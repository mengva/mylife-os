import { SongsPage } from "@/features/music/songs"
import { memberPageMetadata } from "@/lib/seo/metadata"

export const generateMetadata = memberPageMetadata("/music/songs")

export default function Page() {
  return <SongsPage />
}
