"use client"

import { RefreshCw, TriangleAlert } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { useErrorId } from "@/hooks/use-error-id"

interface Props {
  error: unknown
  onRetry: () => void
}

/** Takes the place of a page that broke, inside the app. The whole screen is `ErrorPage`. */
export function SectionError({ error, onRetry }: Props) {
  const { t } = useT("errors/server-error")
  const errorId = useErrorId(error)

  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center text-card-foreground">
      <div className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Button onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden="true" />
        {t("retry")}
      </Button>
      <p className="text-xs text-muted-foreground">
        {t("errorId")}: <b className="font-mono wrap-anywhere">{errorId}</b>
        <br />
        {t("tip")}
      </p>
    </div>
  )
}
