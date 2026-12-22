"use client"

import { useT } from "next-i18next/client"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { NS, SECTION_ICON } from "../backup.constants"
import type { BackupSection } from "../backup.types"

interface Props {
  section: BackupSection
  checked: boolean
  count: number | undefined
  disabled: boolean
  onChange: (checked: boolean) => void
}

export function BackupSectionOption({ section, checked, count, disabled, onChange }: Props) {
  const { t } = useT(NS)
  const Icon = SECTION_ICON[section]
  const id = `backup-${section}`

  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 ${
        checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
      }`}
    >
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(value) => onChange(value)} className="mt-0.5" />
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-tint text-primary" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="font-medium">{t(`section.${section}`)}</span>
          {count !== undefined && (
            <span className="text-xs text-muted-foreground">{t("export.records", { count })}</span>
          )}
        </span>
        <span className="block text-sm text-muted-foreground">{t(`section.${section}Hint`)}</span>
      </span>
    </label>
  )
}
