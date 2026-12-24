import { cn } from "@workspace/ui/lib/utils"
import { MusicCover } from "@/components/music/music-cover"
import type { PlaylistSong } from "../playlists.types"

/** 2×2 mosaic of the first four tracks' covers (empty slots use the border token). */
export function PlaylistCover({ songs, large = false }: { songs: PlaylistSong[]; large?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid shrink-0 grid-cols-2 grid-rows-2 overflow-hidden", large ? "size-24 rounded-2xl" : "size-11 rounded-xl")}
    >
      {[0, 1, 2, 3].map((i) => {
        const song = songs[i]
        if (!song) return <i key={i} className="block bg-border" />
        return (
          <MusicCover
            key={i}
            seed={song.id}
            title={song.title}
            imageUrl={song.coverUrl}
            className={cn("size-full rounded-none shadow-none", large ? "text-xl" : "text-[10px]")}
          />
        )
      })}
    </div>
  )
}
