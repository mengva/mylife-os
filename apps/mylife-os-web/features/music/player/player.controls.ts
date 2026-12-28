import { STOP_TIMEOUT_MS } from "./player.constants"
import type { Player } from "./player.engine"
import type { PlayerQueue, PlayerTrack } from "./player.types"

interface MountedPlayer {
  player: Player
  /** Settles when every listen reported so far is saved, or could not be. */
  saved: () => Promise<void>
}

/** The player of the open app (`usePlayer`); null on the sign-in pages. */
let mounted: MountedPlayer | null = null

/** Returns a function that takes this player away again. */
export function mountPlayer(next: MountedPlayer): () => void {
  mounted = next
  return () => {
    if (mounted === next) mounted = null
  }
}

/** What any page can ask of the one player. What it is doing is in `usePlayerStore`. */
export const playerControls = {
  play: (track: PlayerTrack, queue: PlayerQueue) => mounted?.player.play(track, queue),
  setQueue: (queue: PlayerQueue) => mounted?.player.setQueue(queue),
  toggle: () => mounted?.player.toggle(),
  seek: (seconds: number) => mounted?.player.seek(seconds),
  toggleRepeatOne: () => mounted?.player.toggleRepeatOne(),
  next: () => mounted?.player.next(),
  previous: () => mounted?.player.previous(),
  stop: () => mounted?.player.stop(),
}

/** For signing out: stops the music and waits, but not for long, until the listen is saved. */
export async function stopPlayer(): Promise<void> {
  if (!mounted) return
  mounted.player.stop()
  await Promise.race([mounted.saved(), new Promise((resolve) => setTimeout(resolve, STOP_TIMEOUT_MS))])
}
