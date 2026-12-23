"use client"

import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { UNDO_TOAST_MS } from "../trash.constants"

interface ShowTrashUndoToastOptions {
  message: string
  undoLabel: string
  onUndo: () => void
}

/** Success toast for a delete, with an "Undo" button that puts the item back. */
export function showTrashUndoToast({ message, undoLabel, onUndo }: ShowTrashUndoToastOptions) {
  toast.success(
    (current) => (
      <span className="flex items-center gap-3">
        <span>{message}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="shrink-0"
          onClick={() => {
            // Closed first, so a second click cannot restore twice.
            toast.dismiss(current.id)
            onUndo()
          }}
        >
          {undoLabel}
        </Button>
      </span>
    ),
    { duration: UNDO_TOAST_MS }
  )
}
