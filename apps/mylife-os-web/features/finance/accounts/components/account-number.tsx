"use client"

import { useState } from "react"
import { Copy, Eye, EyeOff } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { Button } from "@workspace/ui/components/button"
import { NS } from "../accounts.constants"
import { maskAccountNumber } from "../accounts.utils"

/** An account number, hidden except its last digits until the user asks to see it. */
export function AccountNumber({ value }: { value: string }) {
  const { t } = useT(NS)
  const [visible, setVisible] = useState(false)
  const toggleLabel = visible ? t("card.hideNumber") : t("card.showNumber")

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t("card.numberCopied"))
    } catch {
      toast.error(t("card.copyError"))
    }
  }

  return (
    <div className="flex items-center gap-1 text-sm">
      <span className="sr-only">{t("card.accountNumber")}:</span>
      <span className="min-w-0 break-all tabular-nums">{visible ? value : maskAccountNumber(value)}</span>
      <Button
        size="icon-sm"
        variant="ghost"
        className="shrink-0 text-muted-foreground"
        onClick={() => setVisible((v) => !v)}
        aria-label={toggleLabel}
        title={toggleLabel}
      >
        {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        className="shrink-0 text-muted-foreground"
        onClick={copy}
        aria-label={t("card.copyNumber")}
        title={t("card.copyNumber")}
      >
        <Copy className="size-3.5" />
      </Button>
    </div>
  )
}
