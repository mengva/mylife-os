"use client"

import { useT } from "next-i18next/client"
import { formatDateOnly } from "@/lib/dates/dates"
import { formatMoney } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { DashboardCashFlow } from "../overview.types"
import { formatChartKey } from "../overview.utils"
import { DashboardEmpty, DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

// Chart geometry (SVG user units; the SVG stretches to its container).
const W = 600
const H = 200
const LEFT = 30
const RIGHT = 580
const TOP = 20
const BASELINE = 180
const GRID_LINES = [40, 100, 160]
const LABEL_COUNT = 5

interface Props {
  cashFlow: DashboardCashFlow
  range: { start: string; end: string }
  currencyCode: string
}

/** Income and expense lines for the period. */
export function CashFlowChart({ cashFlow, range, currencyCode }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { points } = cashFlow
  const max = Math.max(0, ...points.map((p) => Math.max(p.income, p.expense)))
  const hasData = max > 0

  const x = (i: number) => (points.length <= 1 ? (LEFT + RIGHT) / 2 : LEFT + (i * (RIGHT - LEFT)) / (points.length - 1))
  const y = (value: number) => BASELINE - (max > 0 ? (value / max) * (BASELINE - TOP) : 0)
  const line = (pick: (p: (typeof points)[number]) => number) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(pick(p)).toFixed(1)}`).join(" ")
  const incomeLine = line((p) => p.income)
  const incomeArea = points.length
    ? `${incomeLine} L${x(points.length - 1).toFixed(1)} ${BASELINE} L${x(0).toFixed(1)} ${BASELINE}Z`
    : ""
  const slotWidth = points.length > 1 ? (RIGHT - LEFT) / (points.length - 1) : RIGHT - LEFT

  const labelIndexes = Array.from(
    new Set(
      Array.from({ length: Math.min(LABEL_COUNT, points.length) }, (_, k) =>
        Math.round((k * (points.length - 1)) / Math.max(1, Math.min(LABEL_COUNT, points.length) - 1)),
      ),
    ),
  )

  return (
    <DashboardPanel>
      <DashboardPanelTitle href="/reports">
        {t("cashFlow.title")} · {formatDateOnly(range.start)} – {formatDateOnly(range.end)}
      </DashboardPanelTitle>
      {!hasData ? (
        <DashboardEmpty>{t("cashFlow.empty")}</DashboardEmpty>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-[170px] w-full"
            preserveAspectRatio="none"
            role="img"
            aria-label={t("cashFlow.aria", {
              start: formatDateOnly(range.start),
              end: formatDateOnly(range.end),
            })}
          >
            {GRID_LINES.map((gy) => (
              <line key={gy} x1={LEFT} x2={W} y1={gy} y2={gy} stroke="var(--p-line)" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={incomeArea} fill="color-mix(in srgb, var(--p-income) 12%, transparent)" />
            <path
              d={incomeLine}
              fill="none"
              stroke="var(--p-income)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line((p) => p.expense)}
              fill="none"
              stroke="var(--p-expense)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {/* Hover targets: the browser tooltip shows each slot's values. */}
            {points.map((p, i) => (
              <rect key={p.key} x={x(i) - slotWidth / 2} y={0} width={slotWidth} height={BASELINE} fill="transparent">
                <title>
                  {`${formatChartKey(p.key, locale)} · ${t("cashFlow.income")} ${formatMoney(p.income, locale, currencyCode)} · ${t("cashFlow.expenses")} ${formatMoney(p.expense, locale, currencyCode)}`}
                </title>
              </rect>
            ))}
          </svg>
          <div className="mt-1 flex justify-between px-[5%] text-[11px] text-muted-foreground">
            {labelIndexes.map((i) => (
              <span key={points[i]!.key}>{formatChartKey(points[i]!.key, locale)}</span>
            ))}
          </div>
        </>
      )}
      <div className="mt-2 flex gap-5 text-xs text-muted-foreground">
        <span>
          <i className="mr-1.5 inline-block h-0.5 w-3 bg-income align-middle" />
          {t("cashFlow.income")}
        </span>
        <span>
          <i className="mr-1.5 inline-block h-0.5 w-3 bg-expense align-middle" />
          {t("cashFlow.expenses")}
        </span>
      </div>
    </DashboardPanel>
  )
}
