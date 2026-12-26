"use client"

import { X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { TRANSACTION_MAX_ATTACHMENTS } from "@workspace/shared/schema/finance"
import { useReceipts } from "../hooks/use-receipts"
import { NS } from "../transactions.constants"
import type { Transaction } from "../transactions.types"
import { ReceiptFileThumbnail, ReceiptThumbnail } from "./receipt-thumbnail"
import { ReceiptPicker } from "./receipt-picker"

interface Props {
  /** The transaction being edited; null for a new one. */
  transaction: Transaction | null
  /** Chosen images, attached after the transaction is saved. */
  files: File[]
  onChange: (files: File[]) => void
  disabled?: boolean
}

/** Receipts in the transaction form: the saved ones, and new images to attach on save. */
export function ReceiptsField({ transaction, files, onChange, disabled }: Props) {
  const { t } = useT(NS)
  const savedCount = transaction?.attachmentCount ?? 0
  const { receipts } = useReceipts(transaction && savedCount > 0 ? transaction.id : null)
  const room = TRANSACTION_MAX_ATTACHMENTS - savedCount - files.length

  return (
    <div role="group" aria-label={t("receipts.title")} className="space-y-2">
      <p className="text-sm font-medium">{t("receipts.title")}</p>
      {receipts.length + files.length > 0 && (
        <ul className="flex flex-wrap gap-2.5">
          {receipts.map((receipt) => (
            <li key={receipt.id}>
              <ReceiptThumbnail url={receipt.thumbnailUrl} alt={receipt.fileName} />
            </li>
          ))}
          {files.map((file, index) => (
            <li key={`${index}-${file.name}-${file.lastModified}`} className="relative">
              <ReceiptFileThumbnail file={file} alt={file.name} />
              <Button
                type="button"
                size="icon-xs"
                variant="outline"
                className="absolute -top-2 -right-2 rounded-full bg-card"
                onClick={() => onChange(files.filter((_, i) => i !== index))}
                disabled={disabled}
              >
                <X />
                <span className="sr-only">{t("receipts.unselect", { name: file.name })}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ReceiptPicker room={room} onPick={(picked) => onChange([...files, ...picked])} disabled={disabled} />
      {savedCount > 0 && <p className="text-xs text-muted-foreground">{t("receipts.savedHint")}</p>}
    </div>
  )
}
