import type { RouterOutputs } from "@/lib/trpc/types"

/** An audio file of the music library, with its song and the URL to play it from. */
export type PlayerTrack = RouterOutputs["app"]["music"]["library"]["list"]["items"][number]
