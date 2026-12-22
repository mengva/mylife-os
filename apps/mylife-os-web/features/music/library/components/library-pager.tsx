"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { COMMON_NS } from "../library.constants"

interface Props {
  page: number
  total: number
  pageSize: number
  onPage: (page: number) => void
}

/** Previous / next pager. Hidden when everything fits on one page. */
export function LibraryPager({ page, total, pageSize, onPage }: Props) {
  const { t } = useT(COMMON_NS)
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null

  return (
    <div className="mt-4 flex items-center justify-end gap-2 text-sm text-muted-foreground">
      <span className="mr-1 tabular-nums">{t("pageOf", { page, pages })}</span>
      <Button variant="outline" size="icon" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label={t("previousPage")}>
        <ChevronLeft className="size-4" />
      </Button>
      <Button variant="outline" size="icon" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label={t("nextPage")}>
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )
}
