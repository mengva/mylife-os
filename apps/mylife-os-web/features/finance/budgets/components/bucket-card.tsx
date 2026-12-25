"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { BUCKET_COLOR_CLASS } from "@/components/finance/category-color"
import { MoneyText } from "@/components/finance/money-text"
import { roundAmount } from "@/lib/finance/finance-format"
import { COMMON_NS, NS } from "../budgets.constants"
import type { BudgetBucketActual } from "../budgets.types"
import { usagePercent } from "../budgets.utils"
import { UsageBar } from "./usage-bar"

interface Props {
  bucket: BudgetBucketActual
  currencyCode: string
}

export function BucketCard({ bucket, currencyCode }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const color = BUCKET_COLOR_CLASS[bucket.bucket]
  const percent = usagePercent(bucket.spent, bucket.planned)
  const remaining = roundAmount(bucket.planned - bucket.spent)

  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-center justify-between gap-2">
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", color.soft)}>{tc(`bucket.${bucket.bucket}`)}</span>
        {bucket.bucket !== "UNASSIGNED" && <span className="text-sm font-semibold tabular-nums">{percent}%</span>}
      </div>
      <div>
        <MoneyText amount={bucket.spent} currencyCode={currencyCode} className="block text-xl font-bold" />
        {bucket.bucket !== "UNASSIGNED" ? (
          <small className="text-muted-foreground">
            {t("bucket.of")} <MoneyText amount={bucket.planned} currencyCode={currencyCode} />
          </small>
        ) : (
          <small className="text-muted-foreground">{t("bucket.unassignedHint")}</small>
        )}
      </div>
      {bucket.bucket !== "UNASSIGNED" && (
        <>
          <UsageBar percent={percent} barClass={color.bar} />
          <p className={cn("text-xs", remaining < 0 ? "text-expense" : "text-muted-foreground")}>
            {remaining < 0 ? t("bucket.over") : t("bucket.left")}: <MoneyText amount={Math.abs(remaining)} currencyCode={currencyCode} />
          </p>
        </>
      )}
    </article>
  )
}
