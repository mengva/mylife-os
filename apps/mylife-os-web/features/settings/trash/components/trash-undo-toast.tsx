"use client"

import { showActionToast } from "@/lib/toast/action-toast"
import { UNDO_TOAST_MS } from "../trash.constants"

interface ShowTrashUndoToastOptions {
  message: string
  undoLabel: string
  onUndo: () => void
}

/** Success toast for a delete, with an "Undo" button that puts the item back. */
export function showTrashUndoToast({ message, undoLabel, onUndo }: ShowTrashUndoToastOptions) {
  showActionToast({ kind: "success", message, actionLabel: undoLabel, onAction: onUndo, durationMs: UNDO_TOAST_MS })
}
