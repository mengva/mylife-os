"use client"

import type { ReactNode } from "react"
import {
  ArrowLeftRight,
  AudioLines,
  BookOpen,
  Calculator,
  CalendarDays,
  CalendarSync,
  Clock,
  Coins,
  Contact,
  CreditCard,
  GraduationCap,
  HandCoins,
  Images,
  Landmark,
  ListMusic,
  Music,
  Receipt,
  PiggyBank,
  Repeat,
  RotateCcw,
  Tags,
  Target,
  Trash2,
  Wallet,
} from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import type { Locale } from "@workspace/shared/locale/common"
import { NS } from "../trash.constants"
import type { TrashEntity, TrashItem } from "../trash.types"
import { daysLeft, formatDateTime, itemDetails, itemTitle } from "../trash.utils"

const ENTITY_ICONS: Record<TrashEntity, ReactNode> = {
  journalDay: <BookOpen className="size-5" aria-hidden="true" />,
  transaction: <Wallet className="size-5" aria-hidden="true" />,
  transfer: <ArrowLeftRight className="size-5" aria-hidden="true" />,
  account: <Landmark className="size-5" aria-hidden="true" />,
  category: <Tags className="size-5" aria-hidden="true" />,
  debt: <CreditCard className="size-5" aria-hidden="true" />,
  savingsGoal: <PiggyBank className="size-5" aria-hidden="true" />,
  activity: <CalendarDays className="size-5" aria-hidden="true" />,
  goal: <Target className="size-5" aria-hidden="true" />,
  habit: <Repeat className="size-5" aria-hidden="true" />,
  learning: <GraduationCap className="size-5" aria-hidden="true" />,
  categoryBudget: <Calculator className="size-5" aria-hidden="true" />,
  debtPayment: <HandCoins className="size-5" aria-hidden="true" />,
  savingsContribution: <Coins className="size-5" aria-hidden="true" />,
  recurringExpense: <CalendarSync className="size-5" aria-hidden="true" />,
  song: <Music className="size-5" aria-hidden="true" />,
  playlist: <ListMusic className="size-5" aria-hidden="true" />,
  audio: <AudioLines className="size-5" aria-hidden="true" />,
  contact: <Contact className="size-5" aria-hidden="true" />,
  receipt: <Receipt className="size-5" aria-hidden="true" />,
  galleryItem: <Images className="size-5" aria-hidden="true" />,
}

interface TrashItemRowProps {
  item: TrashItem
  locale: Locale
  disabled: boolean
  onRestore: (item: TrashItem) => void
  onDeleteForever: (item: TrashItem) => void
}

export function TrashItemRow({ item, locale, disabled, onRestore, onDeleteForever }: TrashItemRowProps) {
  const { t } = useT(NS)
  const left = daysLeft(item.expiresAt)
  const title = itemTitle(item, t, locale)

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          {ENTITY_ICONS[item.entity]}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
              {t(`entity.${item.entity}`)}
            </span>
            <p className="truncate font-medium">{title}</p>
          </div>
          <p className="truncate text-sm text-muted-foreground">{itemDetails(item, t, locale)}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{t("deletedAt", { date: formatDateTime(item.deletedAt, locale) })}</span>
            <span className={`flex items-center gap-1 ${left <= 3 ? "text-destructive" : ""}`}>
              <Clock className="size-3.5" aria-hidden="true" />
              {left === 0 ? t("expiresToday") : t("expiresIn", { count: left })}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:justify-end">
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => onRestore(item)}>
          <RotateCcw className="size-4" aria-hidden="true" />
          {t("restore")}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={disabled}
          aria-label={`${t("deleteForever")}: ${title}`}
          onClick={() => onDeleteForever(item)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("deleteForever")}</span>
        </Button>
      </div>
    </li>
  )
}
