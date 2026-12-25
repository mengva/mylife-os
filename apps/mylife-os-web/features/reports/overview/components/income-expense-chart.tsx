"use client"

import { useId, useState } from "react"
import { BarChart3 } from "lucide-react"
import { useT } from "next-i18next/client"
import { formatMoney, formatMoneyCompact, roundAmount } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportTrendPoint } from "../overview.types"
import { formatMonthLong, formatMonthShort } from "../overview.utils"
import { ReportEmpty, ReportSection } from "./report-section"

// Chart geometry (SVG user units; the SVG scales to its container width).
const W = 640
const H = 240
const PAD = { top: 12, right: 8, bottom: 28, left: 56 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom
const BAR_GAP = 2
const MAX_BAR_W = 26
const TICKS = 3

/** Round a maximum up to a readable axis step (1, 2, 2.5 or 5 x 10^n). */
function niceStep(max: number): number {
  if (max <= 0) return 1
  const raw = max / TICKS
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10
  return step * power
}

/** Bar with 4px rounded top corners, square at the baseline. */
function barPath(x: number, y: number, w: number, h: number): string {
  if (h <= 0) return ""
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

interface Props {
  trend: ReportTrendPoint[]
  currencyCode: string
}

export function IncomeExpenseChart({ trend, currencyCode }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const hatchId = `expense-hatch-${useId().replace(/:/g, "")}`
  const [active, setActive] = useState<number | null>(null)

  const hasData = trend.some((p) => p.income > 0 || p.expense > 0)
  const step = niceStep(Math.max(...trend.map((p) => Math.max(p.income, p.expense)), 0))
  const yMax = step * TICKS
  const y = (value: number) => PAD.top + PLOT_H - (value / yMax) * PLOT_H
  const groupW = PLOT_W / Math.max(trend.length, 1)
  const barW = Math.min(MAX_BAR_W, (groupW * 0.6 - BAR_GAP) / 2)
  const activePoint = active === null ? null : trend[active]

  const legend = (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded-sm" style={{ background: "var(--p-income)" }} aria-hidden />
        {t("trend.income")}
      </span>
      <span className="flex items-center gap-1.5">
        <svg className="size-3 rounded-sm" viewBox="0 0 12 12" aria-hidden>
          <rect width="12" height="12" style={{ fill: `url(#${hatchId})` }} />
        </svg>
        {t("trend.expense")}
      </span>
    </div>
  )

  return (
    <ReportSection icon={BarChart3} title={t("trend.title")} subtitle={t("trend.subtitle")} aside={hasData ? legend : undefined}>
      {!hasData ? (
        <ReportEmpty>{t("trend.empty")}</ReportEmpty>
      ) : (
        <>
          <div className="relative">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full"
              role="img"
              aria-label={t("trend.ariaLabel")}
              onMouseLeave={() => setActive(null)}
            >
              <defs>
                {/* Expense bars carry a hatch as well as their colour, so they stay distinct without colour vision. */}
                <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="6" height="6" style={{ fill: "var(--p-expense)" }} />
                  <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: "var(--p-surface)", strokeWidth: 2, opacity: 0.55 }} />
                </pattern>
              </defs>

              {/* Recessive grid and y-axis labels */}
              {Array.from({ length: TICKS + 1 }, (_, i) => {
                const value = step * i
                return (
                  <g key={i}>
                    <line
                      x1={PAD.left}
                      x2={W - PAD.right}
                      y1={y(value)}
                      y2={y(value)}
                      style={{ stroke: "var(--p-line)", strokeWidth: 1 }}
                    />
                    <text
                      x={PAD.left - 8}
                      y={y(value)}
                      textAnchor="end"
                      dominantBaseline="middle"
                      style={{ fill: "var(--p-muted)", fontSize: 11 }}
                    >
                      {formatMoneyCompact(value, locale, currencyCode)}
                    </text>
                  </g>
                )
              })}

              {trend.map((point, i) => {
                const gx = PAD.left + i * groupW
                const cx = gx + groupW / 2
                const incomeX = cx - BAR_GAP / 2 - barW
                const expenseX = cx + BAR_GAP / 2
                return (
                  <g key={point.month}>
                    {active === i && (
                      <rect x={gx + 2} y={PAD.top} width={groupW - 4} height={PLOT_H} rx={6} style={{ fill: "var(--p-tint)" }} />
                    )}
                    <path d={barPath(incomeX, y(point.income), barW, PAD.top + PLOT_H - y(point.income))} style={{ fill: "var(--p-income)" }} />
                    <path d={barPath(expenseX, y(point.expense), barW, PAD.top + PLOT_H - y(point.expense))} style={{ fill: `url(#${hatchId})` }} />
                    <text x={cx} y={H - 8} textAnchor="middle" style={{ fill: "var(--p-muted)", fontSize: 11 }}>
                      {formatMonthShort(point.month, locale)}
                    </text>
                    {/* Hit target: the whole column, larger than the bars */}
                    <rect
                      x={gx}
                      y={PAD.top}
                      width={groupW}
                      height={PLOT_H + PAD.bottom}
                      style={{ fill: "transparent" }}
                      tabIndex={0}
                      aria-label={`${formatMonthLong(point.month, locale)}: ${t("trend.income")} ${formatMoney(point.income, locale, currencyCode)}, ${t("trend.expense")} ${formatMoney(point.expense, locale, currencyCode)}`}
                      onMouseEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                    />
                  </g>
                )
              })}

              {/* Baseline */}
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={PAD.top + PLOT_H}
                y2={PAD.top + PLOT_H}
                style={{ stroke: "var(--p-muted)", strokeWidth: 1 }}
              />
            </svg>

            {activePoint && active !== null && (
              <div
                className="pointer-events-none absolute top-2 z-10 w-max -translate-x-1/2 rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md print:hidden"
                style={{ left: `${((PAD.left + active * groupW + groupW / 2) / W) * 100}%` }}
                role="status"
              >
                <p className="mb-1 font-semibold">{formatMonthLong(activePoint.month, locale)}</p>
                <p className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: "var(--p-income)" }} aria-hidden />
                  {t("trend.income")}: <b className="tabular-nums">{formatMoney(activePoint.income, locale, currencyCode)}</b>
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: "var(--p-expense)" }} aria-hidden />
                  {t("trend.expense")}: <b className="tabular-nums">{formatMoney(activePoint.expense, locale, currencyCode)}</b>
                </p>
              </div>
            )}
          </div>

          {/* Table view of the same numbers (screen readers, colour-blind readers, exact values) */}
          <details className="group text-sm print:hidden">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t("trend.showTable")}</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left tabular-nums">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-3 font-medium">{t("trend.month")}</th>
                    <th className="py-1 pr-3 text-right font-medium">{t("trend.income")}</th>
                    <th className="py-1 pr-3 text-right font-medium">{t("trend.expense")}</th>
                    <th className="py-1 text-right font-medium">{t("trend.net")}</th>
                  </tr>
                </thead>
                <tbody>
                  {trend.map((point) => (
                    <tr key={point.month} className="border-t border-border">
                      <td className="py-1.5 pr-3">{formatMonthLong(point.month, locale)}</td>
                      <td className="py-1.5 pr-3 text-right">{formatMoney(point.income, locale, currencyCode)}</td>
                      <td className="py-1.5 pr-3 text-right">{formatMoney(point.expense, locale, currencyCode)}</td>
                      <td className="py-1.5 text-right">{formatMoney(roundAmount(point.income - point.expense), locale, currencyCode)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </ReportSection>
  )
}
