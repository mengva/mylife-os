"use client"

import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { getApiErrorMessage, runWithToast } from "@/lib/toast/run-with-toast"
import { showTrashUndoToast } from "../components/trash-undo-toast"
import { NS } from "../trash.constants"
import type { TrashedResult } from "../trash.types"

/**
 * Like `runWithToast`, for a delete that moves data to the trash:
 * the success toast offers "Undo", which restores the item.
 */
export function useTrashUndo() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()

  // The plain client (not a mutation hook), so Undo still works after the page that deleted has closed.
  const undo = (trashItemId: string) =>
    runWithToast(utils.client.app.settings.trash.restore.mutate({ id: trashItemId }), t("error.action"))
      .then(() => utils.invalidate())
      .catch(() => undefined) // the error toast is already shown

  return async function runWithUndo<T extends TrashedResult>(promise: Promise<T>, fallbackError: string): Promise<T> {
    let result: T
    try {
      result = await promise
    } catch (error) {
      toast.error(getApiErrorMessage(error, fallbackError))
      throw error
    }
    showTrashUndoToast({
      message: result.message,
      undoLabel: t("undo"),
      onUndo: () => void undo(result.data.trashItemId),
    })
    return result
  }
}
