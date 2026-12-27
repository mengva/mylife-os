"use client"

import { RefreshCw } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
  message: string
  onRetry: () => void
  className?: string
}

/** Data that could not be loaded, with a button to try again. A page that broke is `SectionError`. */
export function LoadError({ message, onRetry, className }: Props) {
  const { t } = useT("errors/server-error")

  return (
    <div
      role="alert"
      className={cn("flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-card p-4 text-center", className)}
    >
      <p className="text-destructive">{message}</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden="true" />
        {t("retry")}
      </Button>
    </div>
  )
}
