"use client"

import { useRef, useState } from "react"
import { TRPCClientError } from "@trpc/client"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { useImageUpload } from "@/lib/media/use-image-upload"
import { showActionToast } from "@/lib/toast/action-toast"
import trpc from "@/lib/trpc/client"
import { useTrashUndo } from "@/features/settings/trash"
import { COMMON_NS, NS, RETRY_TOAST_MS } from "../transactions.constants"
import type { AttachState } from "../transactions.types"

/** The saved receipts of a transaction; `null` reads nothing. */
export function useReceipts(transactionId: string | null) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const query = trpc.app.finance.transactions.attachments.list.useQuery(
    { transactionId: transactionId ?? "" },
    { enabled: transactionId !== null }
  )
  const removeMutation = trpc.app.finance.transactions.attachments.remove.useMutation({
    onSuccess: () => utils.app.finance.transactions.invalidate(),
  })

  return {
    receipts: query.data?.items ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    remove: (transactionAttachmentId: string) =>
      runWithUndo(removeMutation.mutateAsync({ transactionAttachmentId }), t("receipts.removeError")),
  }
}

/**
 * Attaches images to a saved transaction, one after the other. The transaction is already saved,
 * so a failure never undoes it: the user is told what failed and can try those images again.
 * Shown as a toast, and as `stateOf` in the receipts dialog, where it stays after the toast is gone.
 */
export function useAttachReceipts() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const upload = useImageUpload()
  const addMutation = trpc.app.finance.transactions.attachments.add.useMutation()
  const [states, setStates] = useState<Record<string, AttachState | undefined>>({})
  const failureToasts = useRef(new Map<string, string>())

  const attach = async (transactionId: string, files: File[]): Promise<void> => {
    if (files.length === 0) return
    const setState = (state: AttachState | undefined) => setStates((all) => ({ ...all, [transactionId]: state }))
    // A new attempt replaces the last failure, so the same images cannot be sent twice.
    const failureToast = failureToasts.current.get(transactionId)
    if (failureToast) toast.dismiss(failureToast) // without an id it would close every toast
    const total = files.length
    const failed: File[] = []
    let reason = ""
    const progress = toast.loading(t("receipts.uploading", { current: 1, total }))

    for (const [index, file] of files.entries()) {
      const message = t("receipts.uploading", { current: index + 1, total })
      toast.loading(message, { id: progress })
      setState({ kind: "busy", message })
      try {
        const assetId = await upload("TRANSACTION_RECEIPT", file)
        await addMutation.mutateAsync({ transactionId, assetId })
      } catch (error) {
        failed.push(file)
        // API refusals come localized; a storage or network failure gets our text.
        const fromApi = error instanceof TRPCClientError && error.data ? error.message : ""
        reason ||= fromApi || t("receipts.uploadError")
      }
    }

    toast.dismiss(progress)
    if (failed.length < total) void utils.app.finance.transactions.invalidate()
    if (failed.length === 0) {
      setState(undefined)
      toast.success(t("receipts.attached"))
      return
    }
    const message = `${t("receipts.failed", { failed: failed.length, total })} ${reason}`
    setState({ kind: "failed", message, files: failed })
    failureToasts.current.set(
      transactionId,
      showActionToast({
        kind: "error",
        message,
        actionLabel: tc("actions.retry"),
        onAction: () => void attach(transactionId, failed),
        durationMs: RETRY_TOAST_MS,
      })
    )
  }

  return { attach, stateOf: (transactionId: string) => states[transactionId] }
}
