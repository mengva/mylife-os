"use client"

import { useState } from "react"
import { ExternalLink, ReceiptText, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"
import { TRANSACTION_MAX_ATTACHMENTS } from "@workspace/shared/schema/finance"
import { Loading } from "@/components/common/loading"
import { formatDateOnly, formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useReceipts } from "../hooks/use-receipts"
import { COMMON_NS, NS } from "../transactions.constants"
import type { AttachState, Transaction } from "../transactions.types"
import { ReceiptPicker } from "./receipt-picker"
import { ReceiptThumbnail } from "./receipt-thumbnail"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: Transaction | null
  onAttach: (transactionId: string, files: File[]) => void
  /** The images being attached to this transaction, or the ones that failed. */
  attachState: AttachState | undefined
}

/** The receipts of a transaction: view them large, add and remove. Also for debt payment and savings rows. */
export function ReceiptsDialog({ open, onOpenChange, transaction, onAttach, attachState }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const { receipts, isLoading, isError, refetch, remove } = useReceipts(open && transaction ? transaction.id : null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingRemove, setPendingRemove] = useState<string | null>(null)
  // The selected receipt can be removed (here or in the trash): then the first one is shown.
  const selected = receipts.find((receipt) => receipt.id === selectedId) ?? receipts[0]

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {t("receipts.title")}{" "}
              <span className="font-normal text-muted-foreground">
                {receipts.length}/{TRANSACTION_MAX_ATTACHMENTS}
              </span>
            </DialogTitle>
            {transaction && (
              <DialogDescription>
                {formatMoney(transaction.amount, locale, transaction.currencyCode)} · {formatDateOnly(transaction.transactionAt)}
                {transaction.note && ` · ${transaction.note}`}
              </DialogDescription>
            )}
          </DialogHeader>

          {isError ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-destructive">{tc("loadError")}</p>
              <Button variant="outline" onClick={() => refetch()}>{tc("actions.retry")}</Button>
            </div>
          ) : isLoading ? (
            <Loading />
          ) : (
            <>
              {selected ? (
                <div className="space-y-3">
                  <ReceiptImage key={selected.url} url={selected.url} alt={selected.fileName} />
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{selected.fileName}</p>
                    <a href={selected.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                      <ExternalLink className="size-4" />
                      {t("receipts.openFull")}
                    </a>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setPendingRemove(selected.id)}
                    >
                      <Trash2 className="size-4" />
                      {tc("actions.delete")}
                    </Button>
                  </div>
                  {receipts.length > 1 && (
                    <ul className="flex flex-wrap gap-2">
                      {receipts.map((receipt, index) => (
                        <li key={receipt.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(receipt.id)}
                            aria-pressed={receipt.id === selected.id}
                            aria-label={t("receipts.show", { number: index + 1 })}
                            className={cn(
                              "block rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                              receipt.id === selected.id && "ring-2 ring-primary"
                            )}
                          >
                            <ReceiptThumbnail url={receipt.thumbnailUrl} alt="" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl bg-muted py-8 text-muted-foreground">
                  <ReceiptText className="size-8" aria-hidden="true" />
                  <p>{t("receipts.empty")}</p>
                </div>
              )}
              <ReceiptPicker
                room={TRANSACTION_MAX_ATTACHMENTS - receipts.length}
                onPick={(files) => transaction && onAttach(transaction.id, files)}
                disabled={attachState?.kind === "busy"}
              />
              {attachState?.kind === "busy" && <p role="status" className="text-xs text-muted-foreground">{attachState.message}</p>}
              {attachState?.kind === "failed" && transaction && (
                <div className="flex items-center gap-3">
                  <p role="alert" className="min-w-0 flex-1 text-xs text-destructive">{attachState.message}</p>
                  <Button size="sm" variant="outline" onClick={() => onAttach(transaction.id, attachState.files)}>
                    {tc("actions.retry")}
                  </Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingRemove !== null}
        onOpenChange={(next) => !next && setPendingRemove(null)}
        title={tc("deleteTitle")}
        description={tc("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        cancelLabel={tc("actions.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (!pendingRemove) return
          try {
            await remove(pendingRemove)
            // The "Undo" toast lies under an open dialog.
            onOpenChange(false)
          } catch {
            // Error toast already shown.
          }
        }}
      />
    </>
  )
}

/** The whole receipt. It is read from storage, so it can fail even when the list was read. */
function ReceiptImage({ url, alt }: { url: string; alt: string }) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const [failed, setFailed] = useState(false)

  return (
    <div className="grid h-[45vh] place-items-center overflow-hidden rounded-xl bg-muted">
      {failed ? (
        <div className="space-y-3 text-center">
          <p className="text-sm text-muted-foreground">{t("receipts.imageError")}</p>
          <Button size="sm" variant="outline" onClick={() => setFailed(false)}>{tc("actions.retry")}</Button>
        </div>
      ) : (
        // Already sized by our API, and private: next/image could not read it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} onError={() => setFailed(true)} className="h-[45vh] w-full object-contain" />
      )}
    </div>
  )
}
