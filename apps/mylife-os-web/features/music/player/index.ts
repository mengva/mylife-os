// Public API of the music player: one player for the whole app, shown by components/layout.
export { PlayerBar } from "./components/player-bar"
export { playerControls, stopPlayer } from "./player.controls"
export { usePlayerStore } from "./player.store"
export { useCurrentTrack } from "./hooks/use-current-track"
export { trackSubtitle } from "./player.utils"
export * from "./player.types"
