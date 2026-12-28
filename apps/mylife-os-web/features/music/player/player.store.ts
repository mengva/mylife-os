import { createUserStore } from "@/lib/store/user-store"
import type { PlayerQueue, PlayerTrack } from "./player.types"

export interface PlayerState {
  current: PlayerTrack | null
  /** The listen of the current track, as it is in the listening history. */
  listenId: string | null
  /** The list the current track was started from. */
  queue: PlayerQueue | null
  isPlaying: boolean
  /** Seconds. */
  position: number
  /** Seconds. */
  duration: number
  hasError: boolean
}

/** What the player is doing. Only `player.engine.ts` changes it; pages use `playerControls`. */
export const usePlayerStore = createUserStore<PlayerState>(() => ({
  current: null,
  listenId: null,
  queue: null,
  isPlaying: false,
  position: 0,
  duration: 0,
  hasError: false,
}))
