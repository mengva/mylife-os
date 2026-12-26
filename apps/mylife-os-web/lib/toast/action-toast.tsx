"use client"

import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"

interface ShowActionToastOptions {
  kind: "success" | "error"
  message: string
  actionLabel: string
  onAction: () => void
  durationMs: number
}

/** A toast with one button, e.g. "Undo" or "Try again". Returns its id. */
export function showActionToast({ kind, message, actionLabel, onAction, durationMs }: ShowActionToastOptions): string {
  return toast[kind](
    (current) => (
      <span className="flex items-center gap-3">
        <span>{message}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="shrink-0"
          onClick={() => {
            // Closed first, so a second click cannot run the action twice.
            toast.dismiss(current.id)
            onAction()
          }}
        >
          {actionLabel}
        </Button>
      </span>
    ),
    { duration: durationMs }
  )
}
