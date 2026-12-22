import { cn } from "@workspace/ui/lib/utils"
import { musicCoverBackground } from "@/components/music/music-cover"
import { demoAudio } from "@/lib/music/music-demo-data"

/** 2×2 mosaic of the first four tracks' covers (empty slots use the border token). */
export function PlaylistCover({ audioIds, large = false }: { audioIds: string[]; large?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid shrink-0 grid-cols-2 overflow-hidden", large ? "size-24 rounded-2xl" : "size-11 rounded-xl")}
    >
      {[0, 1, 2, 3].map((i) => {
        const audio = audioIds[i] ? demoAudio(audioIds[i]!) : undefined
        return (
          <i
            key={i}
            className={cn("block", !audio && "bg-border")}
            style={audio ? { background: musicCoverBackground(audio.songId) } : undefined}
          />
        )
      })}
    </div>
  )
}
